import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard, CurrentOrg } from "../../core";
import type { FullOrganization } from "../../core";
import { ChecklistsService } from "./checklists.service";
import {
  CreateChecklistGroupDto,
  CreateChecklistItemDto,
  UpdateChecklistGroupDto,
  UpdateChecklistItemDto,
} from "./dto/checklist.dto";

@Controller("projetos/:projectId/checklists")
@UseGuards(AuthGuard)
export class ChecklistsController {
  constructor(private checklists: ChecklistsService) {}

  @Get()
  findAll(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
  ) {
    return this.checklists.findAll(org.id, projectId);
  }

  @Post("groups")
  createGroup(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Body() dto: CreateChecklistGroupDto,
  ) {
    return this.checklists.createGroup(org.id, projectId, dto);
  }

  @Patch("groups/:groupId")
  updateGroup(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("groupId") groupId: string,
    @Body() dto: UpdateChecklistGroupDto,
  ) {
    return this.checklists.updateGroup(org.id, projectId, groupId, dto);
  }

  @Delete("groups/:groupId")
  deleteGroup(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.checklists.deleteGroup(org.id, projectId, groupId);
  }

  @Post("groups/:groupId/items")
  createItem(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("groupId") groupId: string,
    @Body() dto: CreateChecklistItemDto,
  ) {
    return this.checklists.createItem(org.id, projectId, groupId, dto);
  }

  @Patch("items/:itemId")
  updateItem(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("itemId") itemId: string,
    @Body() dto: UpdateChecklistItemDto,
  ) {
    return this.checklists.updateItem(org.id, projectId, itemId, dto);
  }

  @Delete("items/:itemId")
  deleteItem(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("itemId") itemId: string,
  ) {
    return this.checklists.deleteItem(org.id, projectId, itemId);
  }
}
