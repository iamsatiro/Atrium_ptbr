import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../core";
import type { CreateContractDto } from "./dto/create-contract.dto";

@Injectable()
export class ContractsService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string, clientId?: string) {
    return this.prisma.contract.findMany({
      where: {
        organizationId,
        ...(clientId ? { clientId } : {}),
      },
      include: {
        client: { select: { id: true, nome: true } },
        _count: { select: { projects: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async create(organizationId: string, dto: CreateContractDto) {
    const client = await this.prisma.client.findFirst({
      where: { id: dto.clientId, organizationId },
      select: { id: true },
    });
    if (!client) {
      throw new NotFoundException("Cliente não encontrado nesta organização");
    }

    return this.prisma.contract.create({
      data: {
        organizationId,
        clientId: dto.clientId,
        valor: dto.valor,
        dataContrato: new Date(dto.dataContrato),
        status: dto.status ?? "ATIVO",
      },
      include: {
        client: { select: { id: true, nome: true } },
        _count: { select: { projects: true } },
      },
    });
  }
}
