import { Controller, Get, UseGuards } from "@nestjs/common";
import { CurrentMember } from "../decorators/current-member.decorator";
import { CurrentOrg } from "../decorators/current-org.decorator";
import { AuthGuard } from "../guards/auth.guard";
import type { FullOrganization, OrgMember } from "../types/authenticated-request";

@Controller("organization")
@UseGuards(AuthGuard)
export class OrganizationController {
  @Get("current")
  getCurrent(
    @CurrentOrg() org: FullOrganization,
    @CurrentMember() member: OrgMember,
  ) {
    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      logo: org.logo,
      role: member.role,
    };
  }
}
