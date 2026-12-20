import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { createReadStream } from "fs";
import { extname } from "path";
import { Readable } from "stream";
import { Prisma, type FileCategory } from "@atrium/database";
import {
  BLOCKED_EXTENSIONS,
  PrismaService,
  STORAGE_PROVIDER,
  sanitizeFilename,
} from "../../core";
import type { StorageProvider } from "../../core";
import type {
  UpdateFileValidationDto,
  UploadProjectFileDto,
} from "./dto/project-file.dto";

@Injectable()
export class ProjectFilesService {
  private readonly logger = new Logger(ProjectFilesService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider,
  ) {}

  private async assertProjectInOrg(organizationId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: { id: true },
    });
    if (!project) {
      throw new NotFoundException("Projeto não encontrado");
    }
  }

  async findAll(
    organizationId: string,
    projectId: string,
    categoria?: FileCategory,
  ) {
    await this.assertProjectInOrg(organizationId, projectId);
    return this.prisma.projectFile.findMany({
      where: {
        projectId,
        ...(categoria ? { categoria } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async upload(
    organizationId: string,
    projectId: string,
    file: Express.Multer.File,
    dto: UploadProjectFileDto,
  ) {
    await this.assertProjectInOrg(organizationId, projectId);

    if (!file) {
      throw new BadRequestException("Nenhum arquivo enviado");
    }

    const extension = extname(file.originalname || "").toLowerCase();
    if (extension && BLOCKED_EXTENSIONS.has(extension)) {
      throw new BadRequestException(`Tipo de arquivo não permitido: ${extension}`);
    }

    const safeName = sanitizeFilename(file.originalname || "arquivo");
    const storageKey = `projetos/${organizationId}/${projectId}/${randomUUID()}-${safeName}`;
    const body: Readable = file.path
      ? createReadStream(file.path)
      : Readable.from(file.buffer);
    const contentType = file.mimetype || "application/octet-stream";

    await this.storage.upload(storageKey, body, file.size, contentType);

    return this.prisma.projectFile.create({
      data: {
        projectId,
        categoria: dto.categoria ?? "DOCUMENTOS",
        nomeOriginal: file.originalname || safeName,
        caminhoArquivo: storageKey,
        enviadoPor: dto.enviadoPor ?? "INTERNO",
        exigeAssinatura: dto.exigeAssinatura ?? false,
      },
    });
  }

  async download(organizationId: string, projectId: string, fileId: string) {
    await this.assertProjectInOrg(organizationId, projectId);
    const record = await this.prisma.projectFile.findFirst({
      where: { id: fileId, projectId },
    });
    if (!record) {
      throw new NotFoundException("Arquivo não encontrado");
    }
    const { body } = await this.storage.download(record.caminhoArquivo);
    return {
      body,
      nomeOriginal: record.nomeOriginal,
    };
  }

  async updateValidation(
    organizationId: string,
    projectId: string,
    fileId: string,
    dto: UpdateFileValidationDto,
  ) {
    await this.assertProjectInOrg(organizationId, projectId);
    const record = await this.prisma.projectFile.findFirst({
      where: { id: fileId, projectId },
      select: { id: true },
    });
    if (!record) {
      throw new NotFoundException("Arquivo não encontrado");
    }

    return this.prisma.projectFile.update({
      where: { id: fileId },
      data: {
        ...(dto.exigeAssinatura !== undefined
          ? { exigeAssinatura: dto.exigeAssinatura }
          : {}),
        ...(dto.assinaturaValida !== undefined
          ? { assinaturaValida: dto.assinaturaValida }
          : {}),
        ...(dto.relatorioValidacao !== undefined
          ? {
              relatorioValidacao:
                dto.relatorioValidacao === null
                  ? Prisma.JsonNull
                  : (dto.relatorioValidacao as Prisma.InputJsonValue),
            }
          : {}),
      },
    });
  }

  async remove(organizationId: string, projectId: string, fileId: string) {
    await this.assertProjectInOrg(organizationId, projectId);
    const record = await this.prisma.projectFile.findFirst({
      where: { id: fileId, projectId },
    });
    if (!record) {
      throw new NotFoundException("Arquivo não encontrado");
    }

    try {
      await this.storage.delete(record.caminhoArquivo);
    } catch (err) {
      this.logger.warn(
        `Falha ao excluir arquivo no storage (${record.caminhoArquivo}): ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }

    await this.prisma.projectFile.delete({ where: { id: fileId } });
    return { deleted: true, id: fileId };
  }
}
