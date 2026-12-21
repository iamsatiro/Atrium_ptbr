import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, type TemplateType } from "@atrium/database";
import ExcelJS from "exceljs";
import { PrismaService, STORAGE_PROVIDER } from "../../core";
import type { StorageProvider } from "../../core";
import type { CreateProjectDto } from "./dto/create-project.dto";
import type { UpdateProjectDto } from "./dto/update-project.dto";
import { getDefaultChecklistGroups } from "./templates/default-checklists";

export interface ProjectListFilters {
  search?: string;
  templateType?: TemplateType;
  internalStatus?: string;
  clientId?: string;
  projectTypeId?: string;
  responsibleUserId?: string;
  tagId?: string;
}

const PROJECT_RELATIONS_INCLUDE = {
  client: { select: { id: true, nome: true, cnpj: true, tipo: true } },
  contract: { select: { id: true, valor: true, status: true, dataContrato: true } },
  projectType: { select: { id: true, name: true, active: true } },
  responsibleUser: { select: { id: true, name: true, email: true } },
  tagLinks: {
    include: { tag: { select: { id: true, name: true, color: true, active: true } } },
  },
  serviceLinks: {
    include: {
      service: { select: { id: true, name: true, active: true, sortOrder: true } },
    },
  },
};

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text.trim();
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("").trim();
    }
    if ("result" in value && value.result !== undefined) {
      return cellToString(value.result as ExcelJS.CellValue);
    }
  }
  return "";
}

function parseOptionalNumber(raw: string): number | undefined {
  if (!raw) return undefined;
  const normalized = raw.replace(/\s+/g, "").replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : Number.NaN;
}

function parseBooleanDefaultTrue(raw: string): boolean {
  if (!raw) return true;
  const v = raw.trim().toLowerCase();
  if (["false", "0", "nao", "não", "n"].includes(v)) return false;
  return true;
}

function normalizeProjectRelations<
  T extends {
    valorDae?: unknown;
    contratoArquivoNome?: unknown;
    contratoArquivoCaminho?: unknown;
    pagamentoValorTotal?: unknown;
    pagamentoCondicoes?: unknown;
    tagLinks?: Array<{ tag: { id: string; name: string; color: string; active: boolean } }>;
    serviceLinks?: Array<{
      service: { id: string; name: string; active: boolean; sortOrder: number };
    }>;
  },
>(project: T) {
  const {
    tagLinks,
    serviceLinks,
    valorDae,
    contratoArquivoNome: _cn,
    contratoArquivoCaminho: _cp,
    pagamentoValorTotal: _pv,
    pagamentoCondicoes: _pc,
    ...rest
  } = project;
  return {
    ...rest,
    valorDae: valorDae === null || valorDae === undefined ? null : Number(valorDae),
    tags: (tagLinks ?? []).map((l) => l.tag),
    services: (serviceLinks ?? [])
      .map((l) => l.service)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider,
  ) {}

  async findAll(organizationId: string, filters: ProjectListFilters = {}) {
    const search = filters.search?.trim();
    const projects = await this.prisma.project.findMany({
      where: {
        organizationId,
        ...(filters.templateType ? { templateType: filters.templateType } : {}),
        ...(filters.internalStatus ? { internalStatus: filters.internalStatus } : {}),
        ...(filters.clientId ? { clientId: filters.clientId } : {}),
        ...(filters.projectTypeId ? { projectTypeId: filters.projectTypeId } : {}),
        ...(filters.responsibleUserId
          ? { responsibleUserId: filters.responsibleUserId }
          : {}),
        ...(filters.tagId ? { tagLinks: { some: { tagId: filters.tagId } } } : {}),
        ...(search
          ? {
              OR: [
                { titulo: { contains: search, mode: "insensitive" } },
                { processoAnterior: { contains: search, mode: "insensitive" } },
                { numeroProcessoAtual: { contains: search, mode: "insensitive" } },
                { client: { nome: { contains: search, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: {
        ...PROJECT_RELATIONS_INCLUDE,
        checklistGroups: {
          select: {
            items: { select: { concluido: true } },
          },
        },
        _count: { select: { files: true, checklistGroups: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    return projects.map(({ checklistGroups, ...project }) => {
      let checklistTotal = 0;
      let checklistDone = 0;
      for (const group of checklistGroups) {
        for (const item of group.items) {
          checklistTotal += 1;
          if (item.concluido) checklistDone += 1;
        }
      }
      return {
        ...normalizeProjectRelations(project),
        checklistTotal,
        checklistDone,
      };
    });
  }

  async findOne(organizationId: string, id: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, organizationId },
      include: {
        client: {
          select: {
            id: true,
            tipo: true,
            nome: true,
            cnpj: true,
            cep: true,
            logradouro: true,
            numero: true,
            complemento: true,
            bairro: true,
            responsavelNome: true,
            responsavelEmail: true,
            responsavelTelefone: true,
            responsavelCargo: true,
            contacts: {
              select: { id: true, role: true, name: true, email: true, phone: true },
              orderBy: { createdAt: "asc" },
            },
          },
        },
        contract: {
          select: { id: true, valor: true, status: true, dataContrato: true },
        },
        projectType: { select: { id: true, name: true, active: true } },
        responsibleUser: { select: { id: true, name: true, email: true } },
        tagLinks: {
          include: { tag: { select: { id: true, name: true, color: true, active: true } } },
        },
        serviceLinks: {
          include: {
            service: { select: { id: true, name: true, active: true, sortOrder: true } },
          },
        },
        checklistGroups: {
          orderBy: { ordem: "asc" },
          include: {
            items: { orderBy: { ordem: "asc" } },
          },
        },
        files: {
          orderBy: { createdAt: "desc" },
        },
        requiredDocuments: {
          orderBy: { ordem: "asc" },
        },
      },
    });
    if (!project) {
      throw new NotFoundException("Projeto não encontrado");
    }
    return normalizeProjectRelations(project);
  }

  async listTeamMembers(organizationId: string) {
    const members = await this.prisma.member.findMany({
      where: { organizationId },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return members.map((m) => ({
      id: m.user.id,
      name: m.user.name,
      email: m.user.email,
      role: m.role,
    }));
  }

  private async assertClientInOrg(organizationId: string, clientId: string) {
    const client = await this.prisma.client.findFirst({
      where: { id: clientId, organizationId },
      select: { id: true },
    });
    if (!client) {
      throw new NotFoundException("Cliente não encontrado nesta organização");
    }
  }

  private async assertContractInOrg(organizationId: string, contractId: string) {
    const contract = await this.prisma.contract.findFirst({
      where: { id: contractId, organizationId },
      select: { id: true },
    });
    if (!contract) {
      throw new NotFoundException("Contrato não encontrado nesta organização");
    }
  }

  private async assertProjectTypeInOrg(organizationId: string, projectTypeId: string) {
    const found = await this.prisma.projectType.findFirst({
      where: { id: projectTypeId, organizationId },
      select: { id: true },
    });
    if (!found) {
      throw new NotFoundException("Tipo de projeto não encontrado nesta organização");
    }
  }

  private async assertResponsibleInOrg(organizationId: string, userId: string) {
    const member = await this.prisma.member.findFirst({
      where: { organizationId, userId },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException("Responsável não pertence a esta organização");
    }
  }

  private async resolveTagsInOrg(organizationId: string, tagIds: string[]) {
    const unique = [...new Set(tagIds.filter(Boolean))];
    if (unique.length === 0) return [];
    const found = await this.prisma.projectTag.findMany({
      where: { organizationId, id: { in: unique } },
      select: { id: true },
    });
    if (found.length !== unique.length) {
      throw new NotFoundException("Uma ou mais TAGs não pertencem a esta organização");
    }
    return unique;
  }

  private async resolveServicesInOrg(organizationId: string, serviceIds: string[]) {
    const unique = [...new Set(serviceIds.filter(Boolean))];
    if (unique.length === 0) return { ids: [] as string[], names: [] as string[] };
    const found = await this.prisma.projectService.findMany({
      where: { organizationId, id: { in: unique } },
      select: { id: true, name: true, sortOrder: true },
      orderBy: { sortOrder: "asc" },
    });
    if (found.length !== unique.length) {
      throw new NotFoundException("Um ou mais serviços não pertencem a esta organização");
    }
    return {
      ids: found.map((s) => s.id),
      names: found.map((s) => s.name),
    };
  }

  async create(organizationId: string, dto: CreateProjectDto) {
    await this.assertClientInOrg(organizationId, dto.clientId);
    if (dto.projectTypeId) {
      await this.assertProjectTypeInOrg(organizationId, dto.projectTypeId);
    }
    if (dto.responsibleUserId) {
      await this.assertResponsibleInOrg(organizationId, dto.responsibleUserId);
    }
    const resolvedTags =
      dto.tagIds !== undefined ? await this.resolveTagsInOrg(organizationId, dto.tagIds) : [];
    const resolvedServices =
      dto.serviceIds !== undefined
        ? await this.resolveServicesInOrg(organizationId, dto.serviceIds)
        : null;

    const templateType: TemplateType = dto.templateType ?? "COMPLETO";
    const defaultGroups = getDefaultChecklistGroups(templateType);
    const sameAddressAsClient = dto.sameAddressAsClient ?? true;
    const servicosSelecionados = resolvedServices
      ? resolvedServices.names
      : (dto.servicosSelecionados ?? []);

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          organizationId,
          titulo: dto.titulo.trim(),
          clientId: dto.clientId,
          contractId: null,
          projectTypeId: dto.projectTypeId || null,
          responsibleUserId: dto.responsibleUserId || null,
          templateType,
          internalStatus: dto.internalStatus ?? "EM_ELABORACAO",
          clientStatus: dto.clientStatus ?? "EM_ANDAMENTO",
          numeroProcessoAtual: dto.numeroProcessoAtual?.trim() || null,
          processoAnterior: dto.processoAnterior?.trim() || null,
          classificacao: dto.classificacao?.trim() || null,
          subclassificacao: dto.subclassificacao?.trim() || null,
          lotacao: dto.lotacao ?? null,
          pavimentos: dto.pavimentos ?? null,
          altura: dto.altura ?? null,
          area: dto.area ?? null,
          areaConstruida: dto.areaConstruida ?? null,
          areaAnalise: dto.areaAnalise ?? null,
          cargaIncendio: dto.cargaIncendio ?? null,
          valorDae: dto.valorDae ?? null,
          daeVencimento: dto.daeVencimento ? new Date(dto.daeVencimento) : null,
          daeStatus: dto.daeStatus ?? "PENDENTE",
          riscosEspeciais: dto.riscosEspeciais?.trim() || null,
          observacoes: dto.observacoes?.trim() || null,
          sameAddressAsClient,
          edificacaoCep: sameAddressAsClient ? null : dto.edificacaoCep?.trim() || null,
          edificacaoLogradouro: sameAddressAsClient
            ? null
            : dto.edificacaoLogradouro?.trim() || null,
          edificacaoNumero: sameAddressAsClient ? null : dto.edificacaoNumero?.trim() || null,
          edificacaoComplemento: sameAddressAsClient
            ? null
            : dto.edificacaoComplemento?.trim() || null,
          edificacaoBairro: sameAddressAsClient ? null : dto.edificacaoBairro?.trim() || null,
          servicosSelecionados: servicosSelecionados as Prisma.InputJsonValue,
          datasCBMSE: (dto.datasCBMSE ?? {}) as Prisma.InputJsonValue,
          ...(resolvedTags.length > 0
            ? { tagLinks: { create: resolvedTags.map((tagId) => ({ tagId })) } }
            : {}),
          ...(resolvedServices && resolvedServices.ids.length > 0
            ? {
                serviceLinks: {
                  create: resolvedServices.ids.map((serviceId) => ({ serviceId })),
                },
              }
            : {}),
        },
      });

      for (const group of defaultGroups) {
        await tx.checklistGroup.create({
          data: {
            projectId: created.id,
            titulo: group.titulo,
            ordem: group.ordem,
            items: {
              create: group.items.map((item) => ({
                titulo: item.titulo,
                ordem: item.ordem,
                concluido: false,
              })),
            },
          },
        });
      }

      const full = await tx.project.findFirst({
        where: { id: created.id },
        include: {
          ...PROJECT_RELATIONS_INCLUDE,
          checklistGroups: {
            orderBy: { ordem: "asc" },
            include: { items: { orderBy: { ordem: "asc" } } },
          },
          files: { orderBy: { createdAt: "desc" } },
        },
      });
      return full ? normalizeProjectRelations(full) : null;
    });
  }

  async update(organizationId: string, id: string, dto: UpdateProjectDto) {
    await this.findOne(organizationId, id);

    if (dto.clientId !== undefined) {
      await this.assertClientInOrg(organizationId, dto.clientId);
    }
    if (dto.contractId) {
      await this.assertContractInOrg(organizationId, dto.contractId);
    }
    if (dto.projectTypeId) {
      await this.assertProjectTypeInOrg(organizationId, dto.projectTypeId);
    }
    if (dto.responsibleUserId) {
      await this.assertResponsibleInOrg(organizationId, dto.responsibleUserId);
    }

    const resolvedTags =
      dto.tagIds !== undefined ? await this.resolveTagsInOrg(organizationId, dto.tagIds) : undefined;
    const resolvedServices =
      dto.serviceIds !== undefined
        ? await this.resolveServicesInOrg(organizationId, dto.serviceIds)
        : undefined;

    const clearAddress = dto.sameAddressAsClient === true;

    const updated = await this.prisma.project.update({
      where: { id },
      data: {
        ...(dto.titulo !== undefined ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.clientId !== undefined ? { clientId: dto.clientId } : {}),
        ...(dto.contractId !== undefined ? { contractId: dto.contractId || null } : {}),
        ...(dto.projectTypeId !== undefined ? { projectTypeId: dto.projectTypeId || null } : {}),
        ...(dto.responsibleUserId !== undefined
          ? { responsibleUserId: dto.responsibleUserId || null }
          : {}),
        ...(dto.templateType !== undefined ? { templateType: dto.templateType } : {}),
        ...(dto.internalStatus !== undefined ? { internalStatus: dto.internalStatus } : {}),
        ...(dto.clientStatus !== undefined ? { clientStatus: dto.clientStatus } : {}),
        ...(dto.numeroProcessoAtual !== undefined
          ? { numeroProcessoAtual: dto.numeroProcessoAtual?.trim() || null }
          : {}),
        ...(dto.processoAnterior !== undefined
          ? { processoAnterior: dto.processoAnterior?.trim() || null }
          : {}),
        ...(dto.classificacao !== undefined
          ? { classificacao: dto.classificacao?.trim() || null }
          : {}),
        ...(dto.subclassificacao !== undefined
          ? { subclassificacao: dto.subclassificacao?.trim() || null }
          : {}),
        ...(dto.lotacao !== undefined ? { lotacao: dto.lotacao } : {}),
        ...(dto.pavimentos !== undefined ? { pavimentos: dto.pavimentos } : {}),
        ...(dto.altura !== undefined ? { altura: dto.altura } : {}),
        ...(dto.area !== undefined ? { area: dto.area } : {}),
        ...(dto.areaConstruida !== undefined ? { areaConstruida: dto.areaConstruida } : {}),
        ...(dto.areaAnalise !== undefined ? { areaAnalise: dto.areaAnalise } : {}),
        ...(dto.cargaIncendio !== undefined ? { cargaIncendio: dto.cargaIncendio } : {}),
        ...(dto.valorDae !== undefined ? { valorDae: dto.valorDae } : {}),
        ...(dto.daeVencimento !== undefined
          ? { daeVencimento: dto.daeVencimento ? new Date(dto.daeVencimento) : null }
          : {}),
        ...(dto.daeStatus !== undefined ? { daeStatus: dto.daeStatus } : {}),
        ...(dto.riscosEspeciais !== undefined
          ? { riscosEspeciais: dto.riscosEspeciais?.trim() || null }
          : {}),
        ...(dto.observacoes !== undefined
          ? { observacoes: dto.observacoes?.trim() || null }
          : {}),
        ...(dto.sameAddressAsClient !== undefined
          ? { sameAddressAsClient: dto.sameAddressAsClient }
          : {}),
        ...(clearAddress
          ? {
              edificacaoCep: null,
              edificacaoLogradouro: null,
              edificacaoNumero: null,
              edificacaoComplemento: null,
              edificacaoBairro: null,
            }
          : {
              ...(dto.edificacaoCep !== undefined
                ? { edificacaoCep: dto.edificacaoCep?.trim() || null }
                : {}),
              ...(dto.edificacaoLogradouro !== undefined
                ? { edificacaoLogradouro: dto.edificacaoLogradouro?.trim() || null }
                : {}),
              ...(dto.edificacaoNumero !== undefined
                ? { edificacaoNumero: dto.edificacaoNumero?.trim() || null }
                : {}),
              ...(dto.edificacaoComplemento !== undefined
                ? { edificacaoComplemento: dto.edificacaoComplemento?.trim() || null }
                : {}),
              ...(dto.edificacaoBairro !== undefined
                ? { edificacaoBairro: dto.edificacaoBairro?.trim() || null }
                : {}),
            }),
        ...(resolvedServices !== undefined
          ? {
              servicosSelecionados: resolvedServices.names as Prisma.InputJsonValue,
              serviceLinks: {
                deleteMany: {},
                ...(resolvedServices.ids.length > 0
                  ? { create: resolvedServices.ids.map((serviceId) => ({ serviceId })) }
                  : {}),
              },
            }
          : dto.servicosSelecionados !== undefined
            ? { servicosSelecionados: dto.servicosSelecionados as Prisma.InputJsonValue }
            : {}),
        ...(resolvedTags !== undefined
          ? {
              tagLinks: {
                deleteMany: {},
                ...(resolvedTags.length > 0
                  ? { create: resolvedTags.map((tagId) => ({ tagId })) }
                  : {}),
              },
            }
          : {}),
        ...(dto.datasCBMSE !== undefined
          ? { datasCBMSE: dto.datasCBMSE as Prisma.InputJsonValue }
          : {}),
      },
      include: {
        ...PROJECT_RELATIONS_INCLUDE,
        checklistGroups: {
          orderBy: { ordem: "asc" },
          include: { items: { orderBy: { ordem: "asc" } } },
        },
        files: { orderBy: { createdAt: "desc" } },
      },
    });
    return normalizeProjectRelations(updated);
  }

  async remove(organizationId: string, id: string) {
    const project = await this.findOne(organizationId, id);

    // Remoção best-effort dos arquivos no storage antes de remover no banco
    for (const file of project.files) {
      try {
        await this.storage.delete(file.caminhoArquivo);
      } catch (err) {
        this.logger.warn(
          `Não foi possível remover arquivo do storage (${file.caminhoArquivo}): ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    await this.prisma.project.delete({ where: { id } });
    return { deleted: true, id };
  }

  async getOverview(organizationId: string) {
    const projects = await this.prisma.project.findMany({
      where: { organizationId },
      select: {
        id: true,
        titulo: true,
        internalStatus: true,
        clientStatus: true,
        datasCBMSE: true,
        updatedAt: true,
        client: { select: { id: true, nome: true } },
        responsibleUser: { select: { id: true, name: true } },
        files: { select: { revisao: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const parseDate = (raw: unknown): number | null => {
      if (typeof raw !== "string" || !raw.trim()) return null;
      const ms = Date.parse(raw);
      return Number.isFinite(ms) ? ms : null;
    };

    const tmtDeltas: number[] = [];
    const tmaDeltas: number[] = [];
    const revisionCounts: number[] = [];
    const nowMs = Date.now();
    const MS_PER_DAY = 86_400_000;

    const projetosComExigencias: Array<{
      id: string;
      titulo: string;
      clientNome: string;
      responsibleName: string | null;
      updatedAt: Date;
    }> = [];

    const projetosTravadosCliente: Array<{
      id: string;
      titulo: string;
      clientNome: string;
      responsibleName: string | null;
      updatedAt: Date;
    }> = [];

    for (const p of projects) {
      if (p.internalStatus === "EM_EXIGENCIA") {
        projetosComExigencias.push({
          id: p.id,
          titulo: p.titulo,
          clientNome: p.client.nome,
          responsibleName: p.responsibleUser?.name ?? null,
          updatedAt: p.updatedAt,
        });
      }
      if (p.clientStatus === "PENDENTE_CLIENTE") {
        projetosTravadosCliente.push({
          id: p.id,
          titulo: p.titulo,
          clientNome: p.client.nome,
          responsibleName: p.responsibleUser?.name ?? null,
          updatedAt: p.updatedAt,
        });
      }

      const datas = (p.datasCBMSE && typeof p.datasCBMSE === "object"
        ? p.datasCBMSE
        : {}) as Record<string, unknown>;

      const protocoloMs = parseDate(datas.dataProtocolo);
      const aprovacaoMs =
        parseDate(datas.dataAprovacao) ?? parseDate(datas.dataEmissaoAVCB);

      if (protocoloMs !== null) {
        const endMs =
          aprovacaoMs ??
          parseDate(datas.dataReanalise) ??
          parseDate(datas.dataExigencia) ??
          parseDate(datas.dataAnalise) ??
          nowMs;
        if (endMs >= protocoloMs) {
          tmtDeltas.push((endMs - protocoloMs) / MS_PER_DAY);
        }
        if (aprovacaoMs !== null && aprovacaoMs >= protocoloMs) {
          tmaDeltas.push((aprovacaoMs - protocoloMs) / MS_PER_DAY);
        }
      }

      const revNums = (p.files ?? [])
        .map((f) => {
          const m = (f.revisao ?? "").match(/(\d+)/);
          return m ? Number(m[1]) + 1 : 0;
        })
        .filter((n) => n > 0);
      let cycles = revNums.length > 0 ? Math.max(...revNums) : 1;
      if (parseDate(datas.dataReanalise) !== null && cycles < 2) {
        cycles = 2;
      }
      revisionCounts.push(cycles);
    }

    const avg = (arr: number[]): number | null =>
      arr.length > 0
        ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10
        : null;

    return {
      conversao: null,
      tmtDias: avg(tmtDeltas),
      mediaRevisoes: avg(revisionCounts),
      tmaDias: avg(tmaDeltas),
      projetosComExigencias,
      projetosTravadosCliente,
    };
  }

  async generateImportTemplate(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Projetos");

    sheet.columns = [
      { header: "titulo", key: "titulo", width: 34 },
      { header: "clienteNome", key: "clienteNome", width: 30 },
      { header: "clienteCnpj", key: "clienteCnpj", width: 20 },
      { header: "templateType", key: "templateType", width: 16 },
      { header: "tipoProjeto", key: "tipoProjeto", width: 20 },
      { header: "responsavelEmail", key: "responsavelEmail", width: 26 },
      { header: "numeroProcessoAtual", key: "numeroProcessoAtual", width: 22 },
      { header: "processoAnterior", key: "processoAnterior", width: 22 },
      { header: "classificacao", key: "classificacao", width: 16 },
      { header: "lotacao", key: "lotacao", width: 10 },
      { header: "pavimentos", key: "pavimentos", width: 12 },
      { header: "altura", key: "altura", width: 10 },
      { header: "area", key: "area", width: 12 },
      { header: "cargaIncendio", key: "cargaIncendio", width: 14 },
      { header: "valorDae", key: "valorDae", width: 14 },
      { header: "riscosEspeciais", key: "riscosEspeciais", width: 24 },
      { header: "observacoes", key: "observacoes", width: 28 },
      { header: "sameAddressAsClient", key: "sameAddressAsClient", width: 20 },
      { header: "edificacaoCep", key: "edificacaoCep", width: 14 },
      { header: "edificacaoLogradouro", key: "edificacaoLogradouro", width: 26 },
      { header: "edificacaoNumero", key: "edificacaoNumero", width: 14 },
      { header: "edificacaoComplemento", key: "edificacaoComplemento", width: 18 },
      { header: "edificacaoBairro", key: "edificacaoBairro", width: 18 },
      { header: "tags", key: "tags", width: 22 },
      { header: "servicos", key: "servicos", width: 28 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE2E8F0" },
    };

    sheet.addRow({
      titulo: "Edifício Comercial Exemplo — PSCIP",
      clienteNome: "Condomínio Residencial Exemplo",
      clienteCnpj: "12.345.678/0001-90",
      templateType: "COMPLETO",
      tipoProjeto: "",
      responsavelEmail: "",
      numeroProcessoAtual: "2026/00045-CBMSE",
      processoAnterior: "",
      classificacao: "C-2",
      lotacao: 150,
      pavimentos: 3,
      altura: 9.5,
      area: 750,
      cargaIncendio: 300,
      valorDae: 450.0,
      riscosEspeciais: "Central de GLP",
      observacoes: "Projeto importado via planilha modelo",
      sameAddressAsClient: "SIM",
      edificacaoCep: "",
      edificacaoLogradouro: "",
      edificacaoNumero: "",
      edificacaoComplemento: "",
      edificacaoBairro: "",
      tags: "",
      servicos: "PSCIP, Hidrantes",
    });

    const out = await workbook.xlsx.writeBuffer();
    return Buffer.from(out);
  }

  async importFromXlsx(
    organizationId: string,
    buffer: Buffer,
  ): Promise<{ created: number; skipped: number; errors: Array<{ row: number; message: string }> }> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
    } catch {
      throw new BadRequestException("Arquivo .xlsx inválido ou corrompido.");
    }

    const sheet = workbook.worksheets[0];
    if (!sheet || sheet.rowCount < 2) {
      return { created: 0, skipped: 0, errors: [] };
    }

    const headerMap = new Map<number, string>();
    sheet.getRow(1).eachCell((cell, colNumber) => {
      const normalized = normalizeHeader(cellToString(cell.value));
      if (normalized) headerMap.set(colNumber, normalized);
    });

    const [clients, existingProjects, projectTypes, members, tags, services] = await Promise.all([
      this.prisma.client.findMany({
        where: { organizationId },
        select: { id: true, nome: true, cnpj: true },
      }),
      this.prisma.project.findMany({
        where: { organizationId },
        select: { clientId: true, titulo: true },
      }),
      this.prisma.projectType.findMany({
        where: { organizationId },
        select: { id: true, name: true },
      }),
      this.prisma.member.findMany({
        where: { organizationId },
        include: { user: { select: { id: true, email: true } } },
      }),
      this.prisma.projectTag.findMany({
        where: { organizationId },
        select: { id: true, name: true },
      }),
      this.prisma.projectService.findMany({
        where: { organizationId },
        select: { id: true, name: true },
      }),
    ]);

    const clientByName = new Map(clients.map((c) => [c.nome.trim().toLowerCase(), c.id]));
    const clientByCnpj = new Map(
      clients
        .map((c) => [(c.cnpj ?? "").replace(/\D/g, ""), c.id] as const)
        .filter(([digits]) => digits.length >= 11),
    );
    const typeByName = new Map(projectTypes.map((t) => [t.name.trim().toLowerCase(), t.id]));
    const memberByEmail = new Map(
      members.map((m) => [m.user.email.trim().toLowerCase(), m.user.id]),
    );
    const tagByName = new Map(tags.map((t) => [t.name.trim().toLowerCase(), t.id]));
    const serviceByName = new Map(services.map((s) => [s.name.trim().toLowerCase(), s.id]));
    const seenProjects = new Set(
      existingProjects.map((p) => `${p.clientId}::${p.titulo.trim().toLowerCase()}`),
    );

    let created = 0;
    let skipped = 0;
    const errors: Array<{ row: number; message: string }> = [];

    for (let rowIdx = 2; rowIdx <= sheet.rowCount; rowIdx += 1) {
      const row = sheet.getRow(rowIdx);
      const rec: Record<string, string> = {};
      let hasAnyValue = false;

      headerMap.forEach((key, colNumber) => {
        const val = cellToString(row.getCell(colNumber).value);
        if (val) hasAnyValue = true;
        rec[key] = val;
      });

      if (!hasAnyValue) continue;

      const titulo = rec.titulo || "";
      if (!titulo) {
        errors.push({ row: rowIdx, message: "Campo 'titulo' é obrigatório." });
        continue;
      }

      const cnpjDigits = (rec.clientecnpj || "").replace(/\D/g, "");
      const clienteNome = (rec.clientenome || "").toLowerCase();
      const clientId =
        (cnpjDigits.length >= 11 ? clientByCnpj.get(cnpjDigits) : undefined) ??
        (clienteNome ? clientByName.get(clienteNome) : undefined);

      if (!clientId) {
        errors.push({
          row: rowIdx,
          message: "Cliente não encontrado na organização (informe 'clienteNome' ou 'clienteCnpj' válido).",
        });
        continue;
      }

      const templateRaw = (rec.templatetype || "COMPLETO").toUpperCase();
      if (
        templateRaw !== "COMPLETO" &&
        templateRaw !== "SIMPLIFICADO" &&
        templateRaw !== "COMPLEMENTAR"
      ) {
        errors.push({
          row: rowIdx,
          message: "Campo 'templateType' deve ser COMPLETO, SIMPLIFICADO ou COMPLEMENTAR.",
        });
        continue;
      }

      const tipoProjetoName = (rec.tipoprojeto || "").toLowerCase();
      const projectTypeId = tipoProjetoName ? typeByName.get(tipoProjetoName) : undefined;
      if (tipoProjetoName && !projectTypeId) {
        errors.push({
          row: rowIdx,
          message: `Tipo de projeto '${rec.tipoprojeto}' não encontrado.`,
        });
        continue;
      }

      const respEmail = (rec.responsavelemail || "").toLowerCase();
      const responsibleUserId = respEmail ? memberByEmail.get(respEmail) : undefined;
      if (respEmail && !responsibleUserId) {
        errors.push({
          row: rowIdx,
          message: `Responsável '${rec.responsavelemail}' não encontrado na equipe.`,
        });
        continue;
      }

      const tagIds: string[] = [];
      let invalidTag: string | null = null;
      if (rec.tags) {
        for (const rawTag of rec.tags.split(/[;,]/)) {
          const tName = rawTag.trim();
          if (!tName) continue;
          const id = tagByName.get(tName.toLowerCase());
          if (!id) {
            invalidTag = tName;
            break;
          }
          tagIds.push(id);
        }
      }
      if (invalidTag) {
        errors.push({ row: rowIdx, message: `TAG '${invalidTag}' não encontrada.` });
        continue;
      }

      const serviceIds: string[] = [];
      let invalidService: string | null = null;
      if (rec.servicos) {
        for (const rawSvc of rec.servicos.split(/[;,]/)) {
          const sName = rawSvc.trim();
          if (!sName) continue;
          const id = serviceByName.get(sName.toLowerCase());
          if (!id) {
            invalidService = sName;
            break;
          }
          serviceIds.push(id);
        }
      }
      if (invalidService) {
        errors.push({ row: rowIdx, message: `Serviço '${invalidService}' não encontrado.` });
        continue;
      }

      const lotacao = parseOptionalNumber(rec.lotacao || "");
      const pavimentos = parseOptionalNumber(rec.pavimentos || "");
      const altura = parseOptionalNumber(rec.altura || "");
      const area = parseOptionalNumber(rec.area || "");
      const cargaIncendio = parseOptionalNumber(rec.cargaincendio || "");
      const valorDae = parseOptionalNumber(rec.valordae || "");

      if (
        [lotacao, pavimentos, altura, area, cargaIncendio, valorDae].some(
          (v) => v !== undefined && Number.isNaN(v),
        )
      ) {
        errors.push({
          row: rowIdx,
          message: "Um ou mais campos numéricos (lotacao, pavimentos, altura, area, cargaIncendio, valorDae) são inválidos.",
        });
        continue;
      }

      const dedupeKey = `${clientId}::${titulo.toLowerCase()}`;
      if (seenProjects.has(dedupeKey)) {
        skipped += 1;
        continue;
      }

      const sameAddressAsClient = parseBooleanDefaultTrue(rec.sameaddressasclient || "");

      await this.create(organizationId, {
        titulo,
        clientId,
        templateType: templateRaw as TemplateType,
        projectTypeId: projectTypeId ?? null,
        responsibleUserId: responsibleUserId ?? null,
        numeroProcessoAtual: rec.numeroprocessoatual || null,
        processoAnterior: rec.processoanterior || null,
        classificacao: rec.classificacao || null,
        lotacao: lotacao !== undefined ? Math.trunc(lotacao) : null,
        pavimentos: pavimentos !== undefined ? Math.trunc(pavimentos) : null,
        altura: altura ?? null,
        area: area ?? null,
        cargaIncendio: cargaIncendio ?? null,
        valorDae: valorDae ?? null,
        riscosEspeciais: rec.riscosespeciais || null,
        observacoes: rec.observacoes || null,
        sameAddressAsClient,
        edificacaoCep: sameAddressAsClient ? null : rec.edificacaocep || null,
        edificacaoLogradouro: sameAddressAsClient ? null : rec.edificacaologradouro || null,
        edificacaoNumero: sameAddressAsClient ? null : rec.edificacaonumero || null,
        edificacaoComplemento: sameAddressAsClient ? null : rec.edificacaocomplemento || null,
        edificacaoBairro: sameAddressAsClient ? null : rec.edificacaobairro || null,
        tagIds,
        serviceIds,
      });

      seenProjects.add(dedupeKey);
      created += 1;
    }

    return { created, skipped, errors };
  }
}
