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
import {
  AuthGuard,
  CurrentMember,
  CurrentOrg,
  CurrentUser,
  Roles,
  RolesGuard,
} from "../../core";
import type { FullOrganization, OrgMember } from "../../core";
import {
  CreateAccessGroupDto,
  CreateOrgUserDto,
  UpdateAccessGroupDto,
  UpdateMemberAccessDto,
} from "./dto/usuarios.dto";
import { UsuariosService } from "./usuarios.service";

@Controller("usuarios")
@UseGuards(AuthGuard)
export class UsuariosController {
  constructor(private usuarios: UsuariosService) {}

  @Get("me-permissions")
  getMyPermissions(
    @CurrentOrg() org: FullOrganization,
    @CurrentMember() member: OrgMember,
  ): Promise<unknown> {
    return this.usuarios.getMyPermissions(org.id, member.id, member.role);
  }

  @Get("members")
  @UseGuards(RolesGuard)
  @Roles("owner", "admin")
  listMembers(@CurrentOrg() org: FullOrganization): Promise<unknown> {
    return this.usuarios.listMembers(org.id);
  }

  @Post("members")
  @UseGuards(RolesGuard)
  @Roles("owner", "admin")
  createMember(
    @CurrentOrg() org: FullOrganization,
    @Body() dto: CreateOrgUserDto,
  ): Promise<unknown> {
    return this.usuarios.createMember(org.id, dto);
  }

  @Patch("members/:memberId/access")
  @UseGuards(RolesGuard)
  @Roles("owner", "admin")
  updateMemberAccess(
    @CurrentOrg() org: FullOrganization,
    @Param("memberId") memberId: string,
    @Body() dto: UpdateMemberAccessDto,
  ): Promise<unknown> {
    return this.usuarios.updateMemberAccess(org.id, memberId, dto);
  }

  @Delete("members/:memberId")
  @UseGuards(RolesGuard)
  @Roles("owner", "admin")
  removeMember(
    @CurrentOrg() org: FullOrganization,
    @CurrentUser() user: { id: string },
    @Param("memberId") memberId: string,
  ): Promise<unknown> {
    return this.usuarios.removeMember(org.id, memberId, user.id);
  }

  @Get("groups")
  @UseGuards(RolesGuard)
  @Roles("owner", "admin")
  listGroups(@CurrentOrg() org: FullOrganization): Promise<unknown> {
    return this.usuarios.listGroups(org.id);
  }

  @Post("groups")
  @UseGuards(RolesGuard)
  @Roles("owner", "admin")
  createGroup(
    @CurrentOrg() org: FullOrganization,
    @Body() dto: CreateAccessGroupDto,
  ): Promise<unknown> {
    return this.usuarios.createGroup(org.id, dto);
  }

  @Patch("groups/:groupId")
  @UseGuards(RolesGuard)
  @Roles("owner", "admin")
  updateGroup(
    @CurrentOrg() org: FullOrganization,
    @Param("groupId") groupId: string,
    @Body() dto: UpdateAccessGroupDto,
  ): Promise<unknown> {
    return this.usuarios.updateGroup(org.id, groupId, dto);
  }

  @Delete("groups/:groupId")
  @UseGuards(RolesGuard)
  @Roles("owner", "admin")
  deleteGroup(
    @CurrentOrg() org: FullOrganization,
    @Param("groupId") groupId: string,
  ): Promise<unknown> {
    return this.usuarios.deleteGroup(org.id, groupId);
  }
}
