import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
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
  ): Promise<unknown> {
    return this.projects.findAll(org.id, {
      search,
      templateType,
      internalStatus,
      clientId,
    });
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
