import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../core";
import type {
  ConvertLeadDto,
  CreateActivityDto,
  CreateLeadDto,
  CreateOpportunityDto,
  UpdateActivityDto,
  UpdateLeadDto,
  UpdateOpportunityDto,
} from "./dto/crm-next.dto";

function normalizeOpportunity<T extends { valor?: unknown }>(opp: T) {
  const { valor, ...rest } = opp;
  return {
    ...rest,
    valor: valor === null || valor === undefined ? null : Number(valor),
  };
}

@Injectable()
export class CrmNextService {
  constructor(private prisma: PrismaService) {}

  // ─── Leads ─────────────────────────────────────────────────────────────────

  async listLeads(organizationId: string, status?: string) {
    return this.prisma.crmLead.findMany({
      where: {
        organizationId,
        ...(status ? { status } : {}),
      },
      include: {
        client: { select: { id: true, nome: true } },
        ownerUser: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createLead(organizationId: string, ownerUserId: string, dto: CreateLeadDto) {
    return this.prisma.crmLead.create({
      data: {
        organizationId,
        ownerUserId,
        nome: dto.nome.trim(),
        empresa: dto.empresa?.trim() || null,
        email: dto.email?.trim() || null,
        telefone: dto.telefone?.trim() || null,
        origem: dto.origem?.trim() || null,
        status: dto.status ?? "NOVO",
        observacoes: dto.observacoes?.trim() || null,
      },
      include: {
        client: { select: { id: true, nome: true } },
        ownerUser: { select: { id: true, name: true } },
      },
    });
  }

  async updateLead(organizationId: string, id: string, dto: UpdateLeadDto) {
    const existing = await this.prisma.crmLead.findFirst({
      where: { id, organizationId },
    });
    if (!existing) throw new NotFoundException("Lead não encontrado.");

    return this.prisma.crmLead.update({
      where: { id },
      data: {
        ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
        ...(dto.empresa !== undefined ? { empresa: dto.empresa?.trim() || null } : {}),
        ...(dto.email !== undefined ? { email: dto.email?.trim() || null } : {}),
        ...(dto.telefone !== undefined ? { telefone: dto.telefone?.trim() || null } : {}),
        ...(dto.origem !== undefined ? { origem: dto.origem?.trim() || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.observacoes !== undefined
          ? { observacoes: dto.observacoes?.trim() || null }
          : {}),
      },
      include: {
        client: { select: { id: true, nome: true } },
        ownerUser: { select: { id: true, name: true } },
      },
    });
  }

  async deleteLead(organizationId: string, id: string) {
    const existing = await this.prisma.crmLead.findFirst({
      where: { id, organizationId },
    });
    if (!existing) throw new NotFoundException("Lead não encontrado.");
    await this.prisma.crmLead.delete({ where: { id } });
    return { deleted: true, id };
  }

  async convertLead(
    organizationId: string,
    ownerUserId: string,
    id: string,
    dto: ConvertLeadDto,
  ): Promise<unknown> {
    const lead = await this.prisma.crmLead.findFirst({
      where: { id, organizationId },
    });
    if (!lead) throw new NotFoundException("Lead não encontrado.");

    const client = await this.prisma.client.create({
      data: {
        organizationId,
        tipo: lead.empresa ? "PJ" : "PF",
        nome: lead.empresa?.trim() || lead.nome,
        responsavelNome: lead.nome,
        responsavelEmail: lead.email,
        responsavelTelefone: lead.telefone,
      },
    });

    const updatedLead = await this.prisma.crmLead.update({
      where: { id },
      data: { status: "CONVERTIDO", clientId: client.id },
    });

    let opportunity = null;
    if (dto.createOpportunity) {
      const createdOpp = await this.prisma.crmOpportunity.create({
        data: {
          organizationId,
          clientId: client.id,
          leadId: lead.id,
          ownerUserId,
          titulo:
            dto.opportunityTitulo?.trim() ||
            `Oportunidade — ${client.nome}`,
          valor: dto.opportunityValor ?? null,
          estagio: "QUALIFICACAO",
          probabilidade: 40,
        },
      });
      opportunity = normalizeOpportunity(createdOpp);
    }

    return { lead: updatedLead, client, opportunity };
  }

  // ─── Opportunities (Pipeline) ──────────────────────────────────────────────

  async listOpportunities(
    organizationId: string,
    filters: { estagio?: string; clientId?: string } = {},
  ): Promise<unknown> {
    const rows = await this.prisma.crmOpportunity.findMany({
      where: {
        organizationId,
        ...(filters.estagio ? { estagio: filters.estagio } : {}),
        ...(filters.clientId ? { clientId: filters.clientId } : {}),
      },
      include: {
        client: { select: { id: true, nome: true } },
        ownerUser: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return rows.map((r) => normalizeOpportunity(r));
  }

  async createOpportunity(
    organizationId: string,
    ownerUserId: string,
    dto: CreateOpportunityDto,
  ): Promise<unknown> {
    const created = await this.prisma.crmOpportunity.create({
      data: {
        organizationId,
        ownerUserId,
        titulo: dto.titulo.trim(),
        clientId: dto.clientId || null,
        leadId: dto.leadId || null,
        valor: dto.valor ?? null,
        estagio: dto.estagio ?? "PROSPECCAO",
        probabilidade: dto.probabilidade ?? 20,
        previsaoFechamento: dto.previsaoFechamento
          ? new Date(dto.previsaoFechamento)
          : null,
        observacoes: dto.observacoes?.trim() || null,
      },
      include: {
        client: { select: { id: true, nome: true } },
        ownerUser: { select: { id: true, name: true } },
      },
    });
    return normalizeOpportunity(created);
  }

  async updateOpportunity(
    organizationId: string,
    id: string,
    dto: UpdateOpportunityDto,
  ): Promise<unknown> {
    const existing = await this.prisma.crmOpportunity.findFirst({
      where: { id, organizationId },
    });
    if (!existing) throw new NotFoundException("Oportunidade não encontrada.");

    const updated = await this.prisma.crmOpportunity.update({
      where: { id },
      data: {
        ...(dto.titulo !== undefined ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.clientId !== undefined ? { clientId: dto.clientId || null } : {}),
        ...(dto.valor !== undefined ? { valor: dto.valor } : {}),
        ...(dto.estagio !== undefined ? { estagio: dto.estagio } : {}),
        ...(dto.probabilidade !== undefined
          ? { probabilidade: dto.probabilidade }
          : {}),
        ...(dto.previsaoFechamento !== undefined
          ? {
              previsaoFechamento: dto.previsaoFechamento
                ? new Date(dto.previsaoFechamento)
                : null,
            }
          : {}),
        ...(dto.observacoes !== undefined
          ? { observacoes: dto.observacoes?.trim() || null }
          : {}),
      },
      include: {
        client: { select: { id: true, nome: true } },
        ownerUser: { select: { id: true, name: true } },
      },
    });
    return normalizeOpportunity(updated);
  }

  async deleteOpportunity(organizationId: string, id: string) {
    const existing = await this.prisma.crmOpportunity.findFirst({
      where: { id, organizationId },
    });
    if (!existing) throw new NotFoundException("Oportunidade não encontrada.");
    await this.prisma.crmOpportunity.delete({ where: { id } });
    return { deleted: true, id };
  }

  // ─── Activities ────────────────────────────────────────────────────────────

  async listActivities(
    organizationId: string,
    filters: { concluida?: boolean; clientId?: string } = {},
  ) {
    return this.prisma.crmActivity.findMany({
      where: {
        organizationId,
        ...(filters.concluida !== undefined
          ? { concluida: filters.concluida }
          : {}),
        ...(filters.clientId ? { clientId: filters.clientId } : {}),
      },
      include: {
        client: { select: { id: true, nome: true } },
        lead: { select: { id: true, nome: true } },
        opportunity: { select: { id: true, titulo: true } },
        ownerUser: { select: { id: true, name: true } },
      },
      orderBy: [{ concluida: "asc" }, { createdAt: "desc" }],
    });
  }

  async createActivity(
    organizationId: string,
    ownerUserId: string,
    dto: CreateActivityDto,
  ) {
    return this.prisma.crmActivity.create({
      data: {
        organizationId,
        ownerUserId,
        tipo: dto.tipo ?? "TAREFA",
        titulo: dto.titulo.trim(),
        descricao: dto.descricao?.trim() || null,
        dataAgendada: dto.dataAgendada ? new Date(dto.dataAgendada) : null,
        clientId: dto.clientId || null,
        leadId: dto.leadId || null,
        opportunityId: dto.opportunityId || null,
      },
      include: {
        client: { select: { id: true, nome: true } },
        lead: { select: { id: true, nome: true } },
        opportunity: { select: { id: true, titulo: true } },
        ownerUser: { select: { id: true, name: true } },
      },
    });
  }

  async updateActivity(
    organizationId: string,
    id: string,
    dto: UpdateActivityDto,
  ) {
    const existing = await this.prisma.crmActivity.findFirst({
      where: { id, organizationId },
    });
    if (!existing) throw new NotFoundException("Atividade não encontrada.");

    return this.prisma.crmActivity.update({
      where: { id },
      data: {
        ...(dto.tipo !== undefined ? { tipo: dto.tipo } : {}),
        ...(dto.titulo !== undefined ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.descricao !== undefined
          ? { descricao: dto.descricao?.trim() || null }
          : {}),
        ...(dto.dataAgendada !== undefined
          ? { dataAgendada: dto.dataAgendada ? new Date(dto.dataAgendada) : null }
          : {}),
        ...(dto.concluida !== undefined ? { concluida: dto.concluida } : {}),
      },
      include: {
        client: { select: { id: true, nome: true } },
        lead: { select: { id: true, nome: true } },
        opportunity: { select: { id: true, titulo: true } },
        ownerUser: { select: { id: true, name: true } },
      },
    });
  }

  async deleteActivity(organizationId: string, id: string) {
    const existing = await this.prisma.crmActivity.findFirst({
      where: { id, organizationId },
    });
    if (!existing) throw new NotFoundException("Atividade não encontrada.");
    await this.prisma.crmActivity.delete({ where: { id } });
    return { deleted: true, id };
  }
}
