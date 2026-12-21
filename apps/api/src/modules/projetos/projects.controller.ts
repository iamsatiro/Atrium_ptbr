import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Response } from "express";
import type { TemplateType } from "@atrium/database";
import { AuthGuard, CurrentOrg } from "../../core";
import type { FullOrganization } from "../../core";
import { CreateProjectDto } from "./dto/create-project.dto";
import { UpdateProjectDto } from "./dto/update-project.dto";
import { ProjectsService } from "./projects.service";

@Controller("projetos")
@UseGuards(AuthGuard)
export class ProjectsController {
  constructor(private projects: ProjectsService) {}

  @Get()
  findAll(
    @CurrentOrg() org: FullOrganization,
    @Query("search") search?: string,
    @Query("templateType") templateType?: TemplateType,
    @Query("internalStatus") internalStatus?: string,
    @Query("clientId") clientId?: string,
    @Query("projectTypeId") projectTypeId?: string,
    @Query("responsibleUserId") responsibleUserId?: string,
    @Query("tagId") tagId?: string,
  ): Promise<unknown> {
    return this.projects.findAll(org.id, {
      search,
      templateType,
      internalStatus,
      clientId,
      projectTypeId,
      responsibleUserId,
      tagId,
    });
  }

  @Get("overview")
  overview(@CurrentOrg() org: FullOrganization): Promise<unknown> {
    return this.projects.getOverview(org.id);
  }

  @Get("members")
  listMembers(@CurrentOrg() org: FullOrganization): Promise<unknown> {
    return this.projects.listTeamMembers(org.id);
  }

  @Get("import-template")
  async downloadImportTemplate(@Res() res: Response): Promise<void> {
    const buffer = await this.projects.generateImportTemplate();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="modelo-importacao-projetos.xlsx"',
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.send(buffer);
  }

  @Post("import")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 10 * 1024 * 1024 } }))
  importProjects(
    @CurrentOrg() org: FullOrganization,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<unknown> {
    if (!file || !file.buffer) {
      throw new BadRequestException("Arquivo .xlsx é obrigatório.");
    }
    if (!file.originalname.toLowerCase().endsWith(".xlsx")) {
      throw new BadRequestException("Apenas arquivos .xlsx são suportados.");
    }
    return this.projects.importFromXlsx(org.id, file.buffer);
  }

  @Get(":id")
  findOne(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ): Promise<unknown> {
    return this.projects.findOne(org.id, id);
  }

  @Post()
  create(
    @CurrentOrg() org: FullOrganization,
    @Body() dto: CreateProjectDto,
  ): Promise<unknown> {
    return this.projects.create(org.id, dto);
  }

  @Patch(":id")
  update(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
    @Body() dto: UpdateProjectDto,
  ): Promise<unknown> {
    return this.projects.update(org.id, id, dto);
  }

  @Delete(":id")
  remove(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ) {
    return this.projects.remove(org.id, id);
  }
}
