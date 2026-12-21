import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { createReadStream } from "fs";
import { extname } from "path";
import { Readable } from "stream";
import {
  resolveContractBillingAccess,
  resolveEffectivePermissions,
  type AccessLevel,
} from "@atrium/shared";
import {
  PrismaService,
  STORAGE_PROVIDER,
  sanitizeFilename,
} from "../../core";
import type { OrgMember, StorageProvider } from "../../core";

export interface InstallmentInput {
  descricao: string;
  vencimento: string;
  valor: number;
  status?: string;
}

export interface UpdateContractBillingInput {
  pagamentoValorTotal?: number | null;
  pagamentoCondicoes?: string | null;
  installments?: InstallmentInput[];
}

@Injectable()
export class ProjectContractBillingService {
  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider,
  ) {}

  async assertAccess(
    organizationId: string,
    member: Pick<OrgMember, "id" | "role">,
    requireEdit: boolean,
  ) {
    const profile = await this.prisma.memberAccessProfile.findFirst({
      where: { organizationId, memberId: member.id },
      include: { group: { select: { name: true, permissions: true } } },
    });

    const groupPerms =
      (profile?.group?.permissions as Partial<Record<string, AccessLevel>> | undefined) ??
      null;
    const customPerms =
      (profile?.customPermissions as Partial<Record<string, AccessLevel>> | undefined) ??
      null;

    const effective = resolveEffectivePermissions(
      member.role,
      groupPerms,
      customPerms,
      profile?.accessMode ?? "GROUP",
    );

    const access = resolveContractBillingAccess({
      role: member.role,
      groupName: profile?.group?.name ?? null,
      effectivePermissions: effective,
    });

    if (!access.canView || (requireEdit && !access.canEdit)) {
      throw new ForbiddenException(
        "Acesso restrito: aba Contrato e Pagamento bloqueada para este perfil.",
      );
    }
  }

  async getForProject(organizationId: string, projectId: string): Promise<unknown> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: {
        id: true,
        contratoArquivoNome: true,
        contratoArquivoCaminho: true,
        pagamentoValorTotal: true,
        pagamentoCondicoes: true,
        installments: { orderBy: { ordem: "asc" } },
      },
    });
    if (!project) {
      throw new NotFoundException("Projeto não encontrado");
    }

    return {
      contratoArquivoNome: project.contratoArquivoNome,
      hasContractPdf: Boolean(project.contratoArquivoCaminho),
      pagamentoValorTotal:
        project.pagamentoValorTotal !== null &&
        project.pagamentoValorTotal !== undefined
          ? Number(project.pagamentoValorTotal)
          : null,
      pagamentoCondicoes: project.pagamentoCondicoes,
      installments: project.installments.map((inst) => ({
        id: inst.id,
        descricao: inst.descricao,
        vencimento: inst.vencimento,
        valor: Number(inst.valor),
        status: inst.status,
        ordem: inst.ordem,
      })),
    };
  }

  async updateForProject(
    organizationId: string,
    projectId: string,
    dto: UpdateContractBillingInput,
  ): Promise<unknown> {
    const existing = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException("Projeto não encontrado");

    await this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...(dto.pagamentoValorTotal !== undefined
          ? { pagamentoValorTotal: dto.pagamentoValorTotal }
          : {}),
        ...(dto.pagamentoCondicoes !== undefined
          ? { pagamentoCondicoes: dto.pagamentoCondicoes?.trim() || null }
          : {}),
      },
    });

    if (dto.installments !== undefined) {
      await this.prisma.projectInstallment.deleteMany({
        where: { organizationId, projectId },
      });
      if (dto.installments.length > 0) {
        await this.prisma.projectInstallment.createMany({
          data: dto.installments.map((inst, idx) => ({
            organizationId,
            projectId,
            descricao: inst.descricao.trim(),
            vencimento: new Date(inst.vencimento),
            valor: inst.valor,
            status: inst.status ?? "PENDENTE",
            ordem: idx,
          })),
        });
      }
    }

    return this.getForProject(organizationId, projectId);
  }

  async uploadContractPdf(
    organizationId: string,
    projectId: string,
    file: Express.Multer.File,
  ): Promise<unknown> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: { id: true, contratoArquivoCaminho: true },
    });
    if (!project) throw new NotFoundException("Projeto não encontrado");
    if (!file) throw new BadRequestException("Arquivo PDF é obrigatório.");

    const ext = extname(file.originalname || "").toLowerCase();
    if (ext !== ".pdf") {
      throw new BadRequestException("O contrato deve ser enviado em formato PDF.");
    }

    const safeName = sanitizeFilename(file.originalname || "contrato.pdf");
    const storageKey = `projetos/${organizationId}/${projectId}/contrato-${randomUUID()}-${safeName}`;
    const body: Readable = file.path
      ? createReadStream(file.path)
      : Readable.from(file.buffer);

    await this.storage.upload(storageKey, body, file.size, "application/pdf");

    if (project.contratoArquivoCaminho) {
      try {
        await this.storage.delete(project.contratoArquivoCaminho);
      } catch {
        // best-effort cleanup
      }
    }

    await this.prisma.project.update({
      where: { id: projectId },
      data: {
        contratoArquivoNome: file.originalname || safeName,
        contratoArquivoCaminho: storageKey,
      },
    });

    return this.getForProject(organizationId, projectId);
  }

  async downloadContractPdf(organizationId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: { contratoArquivoNome: true, contratoArquivoCaminho: true },
    });
    if (!project || !project.contratoArquivoCaminho) {
      throw new NotFoundException("Contrato PDF não encontrado para este projeto.");
    }
    const { body } = await this.storage.download(project.contratoArquivoCaminho);
    return {
      body,
      fileName: project.contratoArquivoNome || "contrato.pdf",
    };
  }
}
