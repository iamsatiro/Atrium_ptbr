import { Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { Prisma, type TemplateType } from "@atrium/database";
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
        ...(search
          ? {
              OR: [
                { titulo: { contains: search, mode: "insensitive" } },
                { processoAnterior: { contains: search, mode: "insensitive" } },
                { client: { nome: { contains: search, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: {
        client: { select: { id: true, nome: true, cnpj: true, tipo: true } },
        contract: { select: { id: true, valor: true, status: true, dataContrato: true } },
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
        ...project,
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
          },
        },
        contract: {
          select: { id: true, valor: true, status: true, dataContrato: true },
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
      },
    });
    if (!project) {
      throw new NotFoundException("Projeto não encontrado");
    }
    return project;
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

  async create(organizationId: string, dto: CreateProjectDto) {
    await this.assertClientInOrg(organizationId, dto.clientId);
    if (dto.contractId) {
      await this.assertContractInOrg(organizationId, dto.contractId);
    }

    const templateType: TemplateType = dto.templateType ?? "COMPLETO";
    const defaultGroups = getDefaultChecklistGroups(templateType);

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          organizationId,
          titulo: dto.titulo.trim(),
          clientId: dto.clientId,
          contractId: dto.contractId || null,
          templateType,
          internalStatus: dto.internalStatus ?? "EM_ELABORACAO",
          clientStatus: dto.clientStatus ?? "EM_ANDAMENTO",
          processoAnterior: dto.processoAnterior?.trim() || null,
          classificacao: dto.classificacao?.trim() || null,
          lotacao: dto.lotacao ?? null,
          pavimentos: dto.pavimentos ?? null,
          altura: dto.altura ?? null,
          area: dto.area ?? null,
          cargaIncendio: dto.cargaIncendio ?? null,
          servicosSelecionados: (dto.servicosSelecionados ?? []) as Prisma.InputJsonValue,
          datasCBMSE: (dto.datasCBMSE ?? {}) as Prisma.InputJsonValue,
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

      return tx.project.findFirst({
        where: { id: created.id },
        include: {
          client: { select: { id: true, nome: true, cnpj: true, tipo: true } },
          contract: { select: { id: true, valor: true, status: true, dataContrato: true } },
          checklistGroups: {
            orderBy: { ordem: "asc" },
            include: { items: { orderBy: { ordem: "asc" } } },
          },
          files: { orderBy: { createdAt: "desc" } },
        },
      });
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

    return this.prisma.project.update({
      where: { id },
      data: {
        ...(dto.titulo !== undefined ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.clientId !== undefined ? { clientId: dto.clientId } : {}),
        ...(dto.contractId !== undefined ? { contractId: dto.contractId || null } : {}),
        ...(dto.templateType !== undefined ? { templateType: dto.templateType } : {}),
        ...(dto.internalStatus !== undefined ? { internalStatus: dto.internalStatus } : {}),
        ...(dto.clientStatus !== undefined ? { clientStatus: dto.clientStatus } : {}),
        ...(dto.processoAnterior !== undefined
          ? { processoAnterior: dto.processoAnterior?.trim() || null }
          : {}),
        ...(dto.classificacao !== undefined
          ? { classificacao: dto.classificacao?.trim() || null }
          : {}),
        ...(dto.lotacao !== undefined ? { lotacao: dto.lotacao } : {}),
        ...(dto.pavimentos !== undefined ? { pavimentos: dto.pavimentos } : {}),
        ...(dto.altura !== undefined ? { altura: dto.altura } : {}),
        ...(dto.area !== undefined ? { area: dto.area } : {}),
        ...(dto.cargaIncendio !== undefined ? { cargaIncendio: dto.cargaIncendio } : {}),
        ...(dto.servicosSelecionados !== undefined
          ? { servicosSelecionados: dto.servicosSelecionados as Prisma.InputJsonValue }
          : {}),
        ...(dto.datasCBMSE !== undefined
          ? { datasCBMSE: dto.datasCBMSE as Prisma.InputJsonValue }
          : {}),
      },
      include: {
        client: { select: { id: true, nome: true, cnpj: true, tipo: true } },
        contract: { select: { id: true, valor: true, status: true, dataContrato: true } },
        checklistGroups: {
          orderBy: { ordem: "asc" },
          include: { items: { orderBy: { ordem: "asc" } } },
        },
        files: { orderBy: { createdAt: "desc" } },
      },
    });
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
}
