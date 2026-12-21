import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { randomBytes } from "crypto";
import { createReadStream } from "fs";
import { readFile } from "fs/promises";
import { extname } from "path";
import { Readable } from "stream";
import {
  PROJECT_CLIENT_STATUS_PROGRESS,
  isClientDocumentLocked,
  type ProjectClientStatus,
} from "@atrium/shared";
import {
  BLOCKED_EXTENSIONS,
  PrismaService,
  STORAGE_PROVIDER,
  sanitizeFilename,
} from "../../core";
import type { StorageProvider } from "../../core";
import { SignatureValidatorService } from "../projetos/signature/signature-validator.service";
import type { PortalUploadFileDto } from "./dto/portal.dto";
import { PortalAccessService } from "./portal-access.service";
import { hashToken } from "./portal.guard";

const THIRTY_DAYS_MS = 30 * 86_400_000;

@Injectable()
export class PortalService {
  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider,
    private signatureValidator: SignatureValidatorService,
    private portalAccess: PortalAccessService,
  ) {}

  async verifyMagicLink(
    rawToken: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const tokenHash = hashToken(rawToken.trim());
    const link = await this.prisma.clientMagicLink.findUnique({
      where: { tokenHash },
      include: {
        user: { select: { id: true, name: true, email: true } },
        client: { select: { id: true, nome: true } },
        organization: { select: { id: true, name: true } },
      },
    });

    if (!link || link.revokedAt || link.expiresAt <= new Date()) {
      throw new UnauthorizedException("Link de acesso inválido, expirado ou revogado.");
    }

    const account = await this.prisma.clientPortalAccount.findFirst({
      where: {
        organizationId: link.organizationId,
        clientId: link.clientId,
        userId: link.userId,
        active: true,
      },
      select: { id: true },
    });
    if (!account) {
      throw new UnauthorizedException("Acesso do cliente revogado.");
    }

    const rawSessionToken = randomBytes(32).toString("base64url");
    const sessionExpiresAt = new Date(Date.now() + THIRTY_DAYS_MS);

    await this.prisma.clientPortalSession.create({
      data: {
        organizationId: link.organizationId,
        clientId: link.clientId,
        userId: link.userId,
        tokenHash: hashToken(rawSessionToken),
        expiresAt: sessionExpiresAt,
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null,
      },
    });

    await this.prisma.clientMagicLink.update({
      where: { id: link.id },
      data: { lastUsedAt: new Date() },
    });

    return {
      rawSessionToken,
      expiresAt: sessionExpiresAt,
      projectId: link.projectId,
      user: link.user,
      client: link.client,
      organization: link.organization,
    };
  }

  async requestNewMagicLink(email: string) {
    const normalized = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalized },
      select: { id: true },
    });
    if (!user) return { requested: true };

    const account = await this.prisma.clientPortalAccount.findFirst({
      where: { userId: user.id, active: true },
      select: { organizationId: true, clientId: true },
    });
    if (!account) return { requested: true };

    const project = await this.prisma.project.findFirst({
      where: { organizationId: account.organizationId, clientId: account.clientId },
      select: { id: true },
      orderBy: { updatedAt: "desc" },
    });
    if (!project) return { requested: true };

    try {
      await this.portalAccess.sendPortalAccess(
        account.organizationId,
        project.id,
        user.id,
        { channel: "EMAIL", email: normalized, expiresInDays: 7 },
      );
    } catch {
      // keep silent when SMTP not configured
    }
    return { requested: true };
  }

  async logout(rawSessionToken?: string) {
    if (!rawSessionToken) return { ok: true };
    await this.prisma.clientPortalSession.updateMany({
      where: { tokenHash: hashToken(rawSessionToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  private async getClientIds(organizationId: string, userId: string): Promise<string[]> {
    const accounts = await this.prisma.clientPortalAccount.findMany({
      where: { organizationId, userId, active: true },
      select: { clientId: true },
    });
    return accounts.map((a) => a.clientId);
  }

  private async assertClientOwnsProject(
    organizationId: string,
    userId: string,
    projectId: string,
  ) {
    const clientIds = await this.getClientIds(organizationId, userId);
    if (clientIds.length === 0) {
      throw new NotFoundException("Projeto não encontrado");
    }
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId, clientId: { in: clientIds } },
      include: {
        client: {
          select: {
            id: true,
            nome: true,
            cep: true,
            logradouro: true,
            numero: true,
            complemento: true,
            bairro: true,
          },
        },
        projectType: { select: { id: true, name: true } },
        responsibleUser: { select: { id: true, name: true } },
        requiredDocuments: { orderBy: { ordem: "asc" } },
        files: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!project) throw new NotFoundException("Projeto não encontrado");
    return project;
  }

  async listClientProjects(organizationId: string, userId: string) {
    const clientIds = await this.getClientIds(organizationId, userId);
    if (clientIds.length === 0) return [];

    const projects = await this.prisma.project.findMany({
      where: { organizationId, clientId: { in: clientIds } },
      select: {
        id: true,
        titulo: true,
        clientStatus: true,
        templateType: true,
        numeroProcessoAtual: true,
        daeStatus: true,
        valorDae: true,
        daeVencimento: true,
        updatedAt: true,
        client: { select: { id: true, nome: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    return projects.map((p) => ({
      ...p,
      progress:
        PROJECT_CLIENT_STATUS_PROGRESS[p.clientStatus as ProjectClientStatus] ?? 0,
      valorDae: p.valorDae !== null && p.valorDae !== undefined ? Number(p.valorDae) : null,
    }));
  }

  async getClientProject(
    organizationId: string,
    userId: string,
    projectId: string,
  ): Promise<Record<string, unknown>> {
    const project = await this.assertClientOwnsProject(
      organizationId,
      userId,
      projectId,
    );

    const daeFile =
      project.files.find(
        (f) =>
          f.enviadoPor === "INTERNO" &&
          (f.tipoDocumento ?? "").trim().toUpperCase() === "DAE",
      ) ?? null;

    const signatureDocs = project.files.filter(
      (f) =>
        f.enviadoPor === "INTERNO" &&
        (f.exigeAssinatura || f.statusDocumento === "PENDENTE_ASSINATURA"),
    );

    const clientFiles = project.files.filter((f) => f.enviadoPor === "CLIENTE");

    const endereco = project.sameAddressAsClient
      ? {
          cep: project.client.cep,
          logradouro: project.client.logradouro,
          numero: project.client.numero,
          complemento: project.client.complemento,
          bairro: project.client.bairro,
        }
      : {
          cep: project.edificacaoCep,
          logradouro: project.edificacaoLogradouro,
          numero: project.edificacaoNumero,
          complemento: project.edificacaoComplemento,
          bairro: project.edificacaoBairro,
        };

    const requiredDocuments = project.requiredDocuments.map((rd) => {
      const uploadedFile =
        clientFiles.find((cf) => cf.requiredDocumentId === rd.id) ?? null;
      return {
        id: rd.id,
        titulo: rd.titulo,
        tipoDocumento: rd.tipoDocumento,
        obrigatorio: rd.obrigatorio,
        ordem: rd.ordem,
        uploadedFile,
      };
    });

    const signatureDocuments = signatureDocs.map((f) => {
      const signedFile = clientFiles.find((cf) => cf.parentFileId === f.id) ?? null;
      return {
        id: f.id,
        projectId: f.projectId,
        categoria: f.categoria,
        nomeOriginal: f.nomeOriginal,
        enviadoPor: f.enviadoPor,
        exigeAssinatura: f.exigeAssinatura,
        assinaturaValida: f.assinaturaValida,
        revisao: f.revisao,
        tipoDocumento: f.tipoDocumento,
        statusDocumento: f.statusDocumento,
        requiredDocumentId: f.requiredDocumentId,
        parentFileId: f.parentFileId,
        createdAt: f.createdAt,
        signedFile,
      };
    });

    const totalDocs = requiredDocuments.length + signatureDocuments.length;
    const completedDocs =
      requiredDocuments.filter((d) => d.uploadedFile !== null).length +
      signatureDocuments.filter(
        (d) => d.signedFile !== null || isClientDocumentLocked(d.statusDocumento),
      ).length;

    return {
      id: project.id,
      titulo: project.titulo,
      clientStatus: project.clientStatus,
      progress:
        PROJECT_CLIENT_STATUS_PROGRESS[project.clientStatus as ProjectClientStatus] ?? 0,
      numeroProcessoAtual: project.numeroProcessoAtual,
      processoAnterior: project.processoAnterior,
      templateType: project.templateType,
      projectTypeName: project.projectType?.name ?? null,
      responsibleUser: project.responsibleUser
        ? { id: project.responsibleUser.id, name: project.responsibleUser.name }
        : null,
      classificacao: project.classificacao,
      subclassificacao: project.subclassificacao,
      lotacao: project.lotacao,
      pavimentos: project.pavimentos,
      altura: project.altura,
      area: project.area,
      areaConstruida: project.areaConstruida,
      areaAnalise: project.areaAnalise,
      cargaIncendio: project.cargaIncendio,
      valorDae:
        project.valorDae !== null && project.valorDae !== undefined
          ? Number(project.valorDae)
          : null,
      daeVencimento: project.daeVencimento,
      daeStatus: project.daeStatus,
      daeFileId: daeFile?.id ?? null,
      daeFileName: daeFile?.nomeOriginal ?? null,
      address: endereco,
      requiredDocuments,
      signatureDocuments,
      docSummary: {
        total: totalDocs,
        completed: completedDocs,
        pending: totalDocs - completedDocs,
      },
    };
  }

  async uploadClientFile(
    organizationId: string,
    userId: string,
    projectId: string,
    file: Express.Multer.File,
    dto: PortalUploadFileDto,
  ): Promise<unknown> {
    await this.assertClientOwnsProject(organizationId, userId, projectId);
    if (!file) throw new BadRequestException("Nenhum arquivo enviado.");

    const extension = extname(file.originalname || "").toLowerCase();
    if (extension && BLOCKED_EXTENSIONS.has(extension)) {
      throw new BadRequestException(`Tipo de arquivo não permitido: ${extension}`);
    }

    let exigeAssinatura = false;
    if (dto.parentFileId) {
      const parent = await this.prisma.projectFile.findFirst({
        where: { id: dto.parentFileId, projectId },
        select: { exigeAssinatura: true },
      });
      if (parent?.exigeAssinatura) exigeAssinatura = true;
    }

    const safeName = sanitizeFilename(file.originalname || "arquivo");
    const storageKey = `projetos/${organizationId}/${projectId}/${Date.now()}-${safeName}`;
    const body: Readable = file.path
      ? createReadStream(file.path)
      : Readable.from(file.buffer);
    await this.storage.upload(
      storageKey,
      body,
      file.size,
      file.mimetype || "application/octet-stream",
    );

    let assinaturaValida: boolean | null = null;
    let relatorioValidacao: unknown;
    if (exigeAssinatura) {
      const buf = file.path ? await readFile(file.path) : Buffer.from(file.buffer ?? []);
      const res = await this.signatureValidator.validateBuffer(
        buf,
        file.originalname || safeName,
      );
      assinaturaValida = res.assinaturaValida;
      relatorioValidacao = res.relatorioValidacao;
    }

    return this.prisma.projectFile.create({
      data: {
        projectId,
        categoria: "DOCUMENTOS",
        nomeOriginal: file.originalname || safeName,
        caminhoArquivo: storageKey,
        enviadoPor: "CLIENTE",
        exigeAssinatura,
        assinaturaValida,
        ...(relatorioValidacao !== undefined
          ? { relatorioValidacao: relatorioValidacao as never }
          : {}),
        ...(dto.tipoDocumento ? { tipoDocumento: dto.tipoDocumento.trim() } : {}),
        ...(dto.requiredDocumentId ? { requiredDocumentId: dto.requiredDocumentId } : {}),
        ...(dto.parentFileId ? { parentFileId: dto.parentFileId } : {}),
      },
    });
  }

  async replaceClientFile(
    organizationId: string,
    userId: string,
    projectId: string,
    fileId: string,
    file: Express.Multer.File,
  ): Promise<unknown> {
    await this.assertClientOwnsProject(organizationId, userId, projectId);
    const existing = await this.prisma.projectFile.findFirst({
      where: { id: fileId, projectId, enviadoPor: "CLIENTE" },
    });
    if (!existing) throw new NotFoundException("Arquivo não encontrado.");

    if (isClientDocumentLocked(existing.statusDocumento)) {
      throw new ForbiddenException(
        "Documento validado ou protocolado não pode ser substituído.",
      );
    }

    if (!file) throw new BadRequestException("Nenhum arquivo enviado.");
    const extension = extname(file.originalname || "").toLowerCase();
    if (extension && BLOCKED_EXTENSIONS.has(extension)) {
      throw new BadRequestException(`Tipo de arquivo não permitido: ${extension}`);
    }

    const safeName = sanitizeFilename(file.originalname || "arquivo");
    const storageKey = `projetos/${organizationId}/${projectId}/${Date.now()}-${safeName}`;
    const body: Readable = file.path
      ? createReadStream(file.path)
      : Readable.from(file.buffer);
    await this.storage.upload(
      storageKey,
      body,
      file.size,
      file.mimetype || "application/octet-stream",
    );

    try {
      await this.storage.delete(existing.caminhoArquivo);
    } catch {
      // best-effort
    }

    let assinaturaValida = existing.assinaturaValida;
    let relatorioValidacao = existing.relatorioValidacao;
    if (existing.exigeAssinatura) {
      const buf = file.path ? await readFile(file.path) : Buffer.from(file.buffer ?? []);
      const res = await this.signatureValidator.validateBuffer(
        buf,
        file.originalname || safeName,
      );
      assinaturaValida = res.assinaturaValida;
      relatorioValidacao = res.relatorioValidacao as never;
    }

    return this.prisma.projectFile.update({
      where: { id: fileId },
      data: {
        nomeOriginal: file.originalname || safeName,
        caminhoArquivo: storageKey,
        assinaturaValida,
        ...(relatorioValidacao !== undefined
          ? { relatorioValidacao: relatorioValidacao as never }
          : {}),
      },
    });
  }

  async deleteClientFile(
    organizationId: string,
    userId: string,
    projectId: string,
    fileId: string,
  ) {
    await this.assertClientOwnsProject(organizationId, userId, projectId);
    const existing = await this.prisma.projectFile.findFirst({
      where: { id: fileId, projectId, enviadoPor: "CLIENTE" },
    });
    if (!existing) throw new NotFoundException("Arquivo não encontrado.");

    if (isClientDocumentLocked(existing.statusDocumento)) {
      throw new ForbiddenException(
        "Documento validado ou protocolado não pode ser excluído.",
      );
    }

    try {
      await this.storage.delete(existing.caminhoArquivo);
    } catch {
      // best-effort
    }

    await this.prisma.projectFile.delete({ where: { id: fileId } });
    return { deleted: true, id: fileId };
  }

  async downloadClientFile(
    organizationId: string,
    userId: string,
    projectId: string,
    fileId: string,
  ) {
    await this.assertClientOwnsProject(organizationId, userId, projectId);
    const record = await this.prisma.projectFile.findFirst({
      where: { id: fileId, projectId },
    });
    if (!record) throw new NotFoundException("Arquivo não encontrado.");

    const isAllowed =
      record.enviadoPor === "CLIENTE" ||
      (record.enviadoPor === "INTERNO" &&
        (record.exigeAssinatura ||
          record.statusDocumento === "PENDENTE_ASSINATURA" ||
          (record.tipoDocumento ?? "").trim().toUpperCase() === "DAE"));
    if (!isAllowed) {
      throw new ForbiddenException("Arquivo não disponível no portal do cliente.");
    }

    const { body } = await this.storage.download(record.caminhoArquivo);
    return { body, nomeOriginal: record.nomeOriginal };
  }

  async assertClientOwnsProjectForBilling(
    organizationId: string,
    userId: string,
    projectId: string,
  ) {
    await this.assertClientOwnsProject(organizationId, userId, projectId);
  }
}
