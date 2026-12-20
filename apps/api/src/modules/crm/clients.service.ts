import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../core";
import type { CreateClientDto } from "./dto/create-client.dto";
import type { UpdateClientDto } from "./dto/update-client.dto";

@Injectable()
export class ClientsService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string, search?: string) {
    const term = search?.trim();
    return this.prisma.client.findMany({
      where: {
        organizationId,
        ...(term
          ? {
              OR: [
                { nome: { contains: term, mode: "insensitive" } },
                { cnpj: { contains: term, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        _count: { select: { projects: true, contracts: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async findOne(organizationId: string, id: string) {
    const client = await this.prisma.client.findFirst({
      where: { id, organizationId },
      include: {
        _count: { select: { projects: true, contracts: true } },
      },
    });
    if (!client) {
      throw new NotFoundException("Cliente não encontrado");
    }
    return client;
  }

  async create(organizationId: string, dto: CreateClientDto) {
    return this.prisma.client.create({
      data: {
        organizationId,
        tipo: dto.tipo ?? "PJ",
        nome: dto.nome.trim(),
        cnpj: dto.cnpj?.trim() || null,
        cep: dto.cep?.trim() || null,
        logradouro: dto.logradouro?.trim() || null,
        numero: dto.numero?.trim() || null,
        complemento: dto.complemento?.trim() || null,
        bairro: dto.bairro?.trim() || null,
      },
      include: {
        _count: { select: { projects: true, contracts: true } },
      },
    });
  }

  async update(organizationId: string, id: string, dto: UpdateClientDto) {
    await this.findOne(organizationId, id);
    return this.prisma.client.update({
      where: { id },
      data: {
        ...(dto.tipo !== undefined ? { tipo: dto.tipo } : {}),
        ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
        ...(dto.cnpj !== undefined ? { cnpj: dto.cnpj?.trim() || null } : {}),
        ...(dto.cep !== undefined ? { cep: dto.cep?.trim() || null } : {}),
        ...(dto.logradouro !== undefined ? { logradouro: dto.logradouro?.trim() || null } : {}),
        ...(dto.numero !== undefined ? { numero: dto.numero?.trim() || null } : {}),
        ...(dto.complemento !== undefined ? { complemento: dto.complemento?.trim() || null } : {}),
        ...(dto.bairro !== undefined ? { bairro: dto.bairro?.trim() || null } : {}),
      },
      include: {
        _count: { select: { projects: true, contracts: true } },
      },
    });
  }

  async remove(organizationId: string, id: string) {
    const client = await this.findOne(organizationId, id);
    if (client._count.projects > 0) {
      throw new ConflictException(
        "Não é possível excluir um cliente que possui projetos vinculados.",
      );
    }
    await this.prisma.client.delete({ where: { id } });
    return { deleted: true, id };
  }
}
