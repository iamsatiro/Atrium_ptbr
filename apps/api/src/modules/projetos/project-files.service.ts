import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { createReadStream } from "fs";
import { readFile } from "fs/promises";
import { extname } from "path";
import { Readable } from "stream";
import nodemailer from "nodemailer";
import { Resend } from "resend";
import { Prisma, type FileCategory } from "@atrium/database";
import { MAX_FILE_SIZE_BYTES } from "@atrium/shared";
import {
  BLOCKED_EXTENSIONS,
  PrismaService,
  STORAGE_PROVIDER,
  sanitizeFilename,
} from "../../core";
import type { StorageProvider } from "../../core";
import type {
  SendFilesForSignatureDto,
  UpdateFileValidationDto,
  UploadProjectFileDto,
} from "./dto/project-file.dto";
import { evaluateDocumentReviewRules } from "./document-validation/document-validation-rules";
import { SignatureValidatorService } from "./signature/signature-validator.service";

async function readStreamToBuffer(
  stream: Readable,
  maxBytes = MAX_FILE_SIZE_BYTES,
): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of stream) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array);
    total += buf.length;
    if (total > maxBytes) {
      stream.destroy();
      throw new BadRequestException("Arquivo excede o limite permitido para validação");
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

@Injectable()
export class ProjectFilesService {
  private readonly logger = new Logger(ProjectFilesService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider,
    private signatureValidator: SignatureValidatorService,
  ) {}

  private async assertProjectInOrg(organizationId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: {
        id: true,
        sameAddressAsClient: true,
        edificacaoCep: true,
        edificacaoLogradouro: true,
        edificacaoNumero: true,
        edificacaoBairro: true,
        client: {
          select: {
            cnpj: true,
            cep: true,
            logradouro: true,
            numero: true,
            bairro: true,
          },
        },
      },
    });
    if (!project) {
      throw new NotFoundException("Projeto não encontrado");
    }
    return project;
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
    const project = await this.assertProjectInOrg(organizationId, projectId);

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

    const exigeAssinatura = dto.exigeAssinatura ?? false;
    const isPdf = extension === ".pdf";
    let fileBuffer: Buffer | null = null;
    if (exigeAssinatura || isPdf) {
      fileBuffer = file.path
        ? await readFile(file.path)
        : Buffer.from(file.buffer ?? []);
    }

    let assinaturaValida: boolean | null = null;
    let relatorioValidacao: Prisma.InputJsonValue | typeof Prisma.JsonNull | undefined;

    if (exigeAssinatura && fileBuffer) {
      const result = await this.signatureValidator.validateBuffer(
        fileBuffer,
        file.originalname || safeName,
      );
      assinaturaValida = result.assinaturaValida;
      relatorioValidacao = result.relatorioValidacao as unknown as Prisma.InputJsonValue;
    }

    const { reviewFlags, extractedValorDae } = evaluateDocumentReviewRules({
      fileName: file.originalname || safeName,
      mimetype: file.mimetype,
      sizeBytes: file.size ?? fileBuffer?.length ?? 0,
      buffer: fileBuffer,
      tipoDocumento: dto.tipoDocumento,
      projectContext: project,
    });

    if (
      extractedValorDae !== null &&
      typeof this.prisma.project.update === "function"
    ) {
      await this.prisma.project.update({
        where: { id: projectId },
        data: { valorDae: extractedValorDae },
      });
    }

    return this.prisma.projectFile.create({
      data: {
        projectId,
        categoria: dto.categoria ?? "DOCUMENTOS",
        nomeOriginal: file.originalname || safeName,
        caminhoArquivo: storageKey,
        enviadoPor: dto.enviadoPor ?? "INTERNO",
        exigeAssinatura,
        assinaturaValida,
        ...(relatorioValidacao !== undefined ? { relatorioValidacao } : {}),
        ...(dto.revisao !== undefined ? { revisao: dto.revisao.trim() || null } : {}),
        ...(dto.tipoDocumento !== undefined
          ? { tipoDocumento: dto.tipoDocumento.trim() || null }
          : {}),
        ...(dto.statusDocumento !== undefined
          ? { statusDocumento: dto.statusDocumento }
          : {}),
        ...(dto.requiredDocumentId !== undefined
          ? { requiredDocumentId: dto.requiredDocumentId || null }
          : {}),
        ...(dto.parentFileId !== undefined
          ? { parentFileId: dto.parentFileId || null }
          : {}),
        reviewFlags: reviewFlags as unknown as Prisma.InputJsonValue,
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

  async preview(organizationId: string, projectId: string, fileId: string) {
    await this.assertProjectInOrg(organizationId, projectId);
    const record = await this.prisma.projectFile.findFirst({
      where: { id: fileId, projectId },
    });
    if (!record) {
      throw new NotFoundException("Arquivo não encontrado");
    }
    if (extname(record.nomeOriginal || "").toLowerCase() !== ".pdf") {
      throw new BadRequestException(
        "Pré-visualização inline disponível apenas para arquivos PDF",
      );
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
    });
    if (!record) {
      throw new NotFoundException("Arquivo não encontrado");
    }

    const turningOnSignature =
      dto.exigeAssinatura === true && record.exigeAssinatura === false;

    if (turningOnSignature) {
      const { body } = await this.storage.download(record.caminhoArquivo);
      const buffer = await readStreamToBuffer(body);
      const result = await this.signatureValidator.validateBuffer(
        buffer,
        record.nomeOriginal,
        { fileId: record.id },
      );
      return this.prisma.projectFile.update({
        where: { id: fileId },
        data: {
          exigeAssinatura: true,
          assinaturaValida: result.assinaturaValida,
          relatorioValidacao: result.relatorioValidacao as unknown as Prisma.InputJsonValue,
          ...(dto.revisao !== undefined ? { revisao: dto.revisao?.trim() || null } : {}),
          ...(dto.tipoDocumento !== undefined
            ? { tipoDocumento: dto.tipoDocumento?.trim() || null }
            : {}),
          ...(dto.statusDocumento !== undefined
            ? { statusDocumento: dto.statusDocumento }
            : {}),
        },
      });
    }

    return this.prisma.projectFile.update({
      where: { id: fileId },
      data: {
        ...(dto.exigeAssinatura !== undefined
          ? { exigeAssinatura: dto.exigeAssinatura }
          : {}),
        ...(dto.revisao !== undefined ? { revisao: dto.revisao?.trim() || null } : {}),
        ...(dto.tipoDocumento !== undefined
          ? { tipoDocumento: dto.tipoDocumento?.trim() || null }
          : {}),
        ...(dto.statusDocumento !== undefined
          ? { statusDocumento: dto.statusDocumento }
          : {}),
      },
    });
  }

  async revalidate(organizationId: string, projectId: string, fileId: string) {
    await this.assertProjectInOrg(organizationId, projectId);
    const record = await this.prisma.projectFile.findFirst({
      where: { id: fileId, projectId },
    });
    if (!record) {
      throw new NotFoundException("Arquivo não encontrado");
    }
    if (!record.exigeAssinatura) {
      throw new BadRequestException("Este arquivo não exige assinatura digital");
    }

    const { body } = await this.storage.download(record.caminhoArquivo);
    const buffer = await readStreamToBuffer(body);
    const result = await this.signatureValidator.validateBuffer(
      buffer,
      record.nomeOriginal,
      { fileId: record.id },
    );

    return this.prisma.projectFile.update({
      where: { id: fileId },
      data: {
        assinaturaValida: result.assinaturaValida,
        relatorioValidacao: result.relatorioValidacao as unknown as Prisma.InputJsonValue,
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

  async sendPendingSignatureEmail(
    organizationId: string,
    projectId: string,
    dto: SendFilesForSignatureDto,
  ) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: {
        id: true,
        titulo: true,
        client: {
          select: {
            nome: true,
            responsavelNome: true,
            responsavelEmail: true,
          },
        },
      },
    });
    if (!project) {
      throw new NotFoundException("Projeto não encontrado");
    }

    const to = dto.to?.trim() || project.client?.responsavelEmail?.trim();
    if (!to) {
      throw new BadRequestException(
        "Informe um e-mail de destino ou cadastre o e-mail do responsável no cliente.",
      );
    }

    const pendingFiles = await this.prisma.projectFile.findMany({
      where: {
        projectId,
        statusDocumento: "PENDENTE_ASSINATURA",
        enviadoPor: "INTERNO",
      },
      orderBy: { createdAt: "asc" },
    });

    if (pendingFiles.length === 0) {
      throw new BadRequestException(
        "Nenhum documento interno com status 'Pendente assinatura' encontrado neste projeto.",
      );
    }

    const attachments = await Promise.all(
      pendingFiles.map(async (f) => {
        const { body } = await this.storage.download(f.caminhoArquivo);
        const content = await readStreamToBuffer(body);
        return {
          filename: f.nomeOriginal,
          content,
        };
      }),
    );

    const subject =
      dto.subject?.trim() ||
      `Documentos para assinatura — ${project.titulo}`;
    const text =
      dto.message?.trim() ||
      `Olá${project.client?.responsavelNome ? ` ${project.client.responsavelNome}` : ""},\n\nSeguem em anexo ${pendingFiles.length} documento(s) do projeto "${project.titulo}" para assinatura digital.\n\nAtenciosamente,\nEquipe DGP / Satyr`;

    if (process.env.SMTP_HOST) {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: process.env.SMTP_SECURE === "true" || port === 465,
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@satyr.local",
        to,
        subject,
        text,
        attachments,
      });
    } else if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from:
          process.env.EMAIL_FROM ||
          process.env.SMTP_FROM ||
          "onboarding@resend.dev",
        to,
        subject,
        text,
        attachments: attachments.map((a) => ({
          filename: a.filename,
          content: a.content,
        })),
      });
    } else {
      throw new BadRequestException(
        "Envio de e-mail não configurado no servidor. Configure SMTP_HOST/SMTP_USER/SMTP_PASS (ou RESEND_API_KEY) nas variáveis de ambiente.",
      );
    }

    return {
      sent: true,
      to,
      fileCount: pendingFiles.length,
      fileNames: pendingFiles.map((f) => f.nomeOriginal),
    };
  }
}
