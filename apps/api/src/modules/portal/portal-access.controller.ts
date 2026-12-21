import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { AuthGuard, CurrentOrg, CurrentUser, Roles, RolesGuard } from "../../core";
import type { FullOrganization } from "../../core";
import { SendPortalAccessDto } from "./dto/portal.dto";
import { PortalAccessService } from "./portal-access.service";

@Controller("projetos/:projectId/portal-access")
@UseGuards(AuthGuard)
export class PortalAccessController {
  constructor(private portalAccess: PortalAccessService) {}

  @Get()
  listLinks(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
  ): Promise<unknown> {
    return this.portalAccess.listLinks(org.id, projectId);
  }

  @Post("send")
  sendAccess(
    @CurrentOrg() org: FullOrganization,
    @CurrentUser() user: { id: string },
    @Param("projectId") projectId: string,
    @Body() dto: SendPortalAccessDto,
  ): Promise<unknown> {
    return this.portalAccess.sendPortalAccess(org.id, projectId, user.id, dto);
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles("owner", "admin")
  @Post(":linkId/revoke")
  revokeLink(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("linkId") linkId: string,
  ): Promise<unknown> {
    return this.portalAccess.revokeLink(org.id, projectId, linkId);
  }
}
