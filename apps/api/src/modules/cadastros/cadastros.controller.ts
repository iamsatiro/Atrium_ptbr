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
import { AuthGuard, CurrentOrg } from "../../core";
import type { FullOrganization } from "../../core";
import { CadastrosService } from "./cadastros.service";
import {
  CreateProjectServiceDto,
  CreateProjectTagDto,
  CreateProjectTypeDto,
  UpdateProjectServiceDto,
  UpdateProjectTagDto,
  UpdateProjectTypeDto,
} from "./dto/cadastros.dto";

function parseActiveQuery(active?: string): boolean | undefined {
  if (active === "true") return true;
  if (active === "false") return false;
  return undefined;
}

@Controller("cadastros")
@UseGuards(AuthGuard)
export class CadastrosController {
  constructor(private cadastros: CadastrosService) {}

  // ─── TAGs ───────────────────────────────────────────────────────────────────

  @Get("tags")
  findAllTags(
    @CurrentOrg() org: FullOrganization,
    @Query("active") active?: string,
  ): Promise<unknown> {
    return this.cadastros.findAllTags(org.id, parseActiveQuery(active));
  }

  @Post("tags")
  createTag(
    @CurrentOrg() org: FullOrganization,
    @Body() dto: CreateProjectTagDto,
  ): Promise<unknown> {
    return this.cadastros.createTag(org.id, dto);
  }

  @Patch("tags/:id")
  updateTag(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
    @Body() dto: UpdateProjectTagDto,
  ): Promise<unknown> {
    return this.cadastros.updateTag(org.id, id, dto);
  }

  @Delete("tags/:id")
  removeTag(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ): Promise<unknown> {
    return this.cadastros.removeTag(org.id, id);
  }

  // ─── Tipos de Projeto ───────────────────────────────────────────────────────

  @Get("project-types")
  findAllProjectTypes(
    @CurrentOrg() org: FullOrganization,
    @Query("active") active?: string,
  ): Promise<unknown> {
    return this.cadastros.findAllProjectTypes(org.id, parseActiveQuery(active));
  }

  @Post("project-types")
  createProjectType(
    @CurrentOrg() org: FullOrganization,
    @Body() dto: CreateProjectTypeDto,
  ): Promise<unknown> {
    return this.cadastros.createProjectType(org.id, dto);
  }

  @Patch("project-types/:id")
  updateProjectType(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
    @Body() dto: UpdateProjectTypeDto,
  ): Promise<unknown> {
    return this.cadastros.updateProjectType(org.id, id, dto);
  }

  @Delete("project-types/:id")
  removeProjectType(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ): Promise<unknown> {
    return this.cadastros.removeProjectType(org.id, id);
  }

  // ─── Serviços de Projeto ────────────────────────────────────────────────────

  @Get("project-services")
  findAllProjectServices(
    @CurrentOrg() org: FullOrganization,
    @Query("active") active?: string,
  ): Promise<unknown> {
    return this.cadastros.findAllProjectServices(org.id, parseActiveQuery(active));
  }

  @Post("project-services")
  createProjectService(
    @CurrentOrg() org: FullOrganization,
    @Body() dto: CreateProjectServiceDto,
  ): Promise<unknown> {
    return this.cadastros.createProjectService(org.id, dto);
  }

  @Patch("project-services/:id")
  updateProjectService(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
    @Body() dto: UpdateProjectServiceDto,
  ): Promise<unknown> {
    return this.cadastros.updateProjectService(org.id, id, dto);
  }

  @Delete("project-services/:id")
  removeProjectService(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ): Promise<unknown> {
    return this.cadastros.removeProjectService(org.id, id);
  }
}
