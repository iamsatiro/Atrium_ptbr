import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";
import { AuthGuard, CurrentOrg, PrismaService } from "../../core";
import type { FullOrganization } from "../../core";

export class CreateRequiredDocDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  titulo: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  tipoDocumento?: string;

  @IsOptional()
  @IsBoolean()
  obrigatorio?: boolean;
}

@Controller("projetos/:projectId/required-documents")
@UseGuards(AuthGuard)
export class ProjectRequiredDocsController {
  constructor(private prisma: PrismaService) {}

  private async assertProject(organizationId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: { id: true },
    });
    if (!project) throw new NotFoundException("Projeto não encontrado");
  }

  @Get()
  async list(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
  ): Promise<unknown> {
    await this.assertProject(org.id, projectId);
    return this.prisma.projectRequiredDocument.findMany({
      where: { organizationId: org.id, projectId },
      orderBy: { ordem: "asc" },
    });
  }

  @Post()
  async create(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Body() dto: CreateRequiredDocDto,
  ): Promise<unknown> {
    await this.assertProject(org.id, projectId);
    const count = await this.prisma.projectRequiredDocument.count({
      where: { organizationId: org.id, projectId },
    });
    return this.prisma.projectRequiredDocument.create({
      data: {
        organizationId: org.id,
        projectId,
        titulo: dto.titulo.trim(),
        tipoDocumento: dto.tipoDocumento?.trim() || null,
        obrigatorio: dto.obrigatorio ?? true,
        ordem: count,
      },
    });
  }

  @Delete(":docId")
  async remove(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("docId") docId: string,
  ): Promise<unknown> {
    const doc = await this.prisma.projectRequiredDocument.findFirst({
      where: { id: docId, projectId, organizationId: org.id },
    });
    if (!doc) throw new NotFoundException("Documento mínimo não encontrado");
    await this.prisma.projectRequiredDocument.delete({ where: { id: docId } });
    return { deleted: true, id: docId };
  }
}
