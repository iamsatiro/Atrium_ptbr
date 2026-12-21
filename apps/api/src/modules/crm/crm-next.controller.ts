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
import { AuthGuard, CurrentOrg, CurrentUser } from "../../core";
import type { FullOrganization } from "../../core";
import { CrmNextService } from "./crm-next.service";
import {
  ConvertLeadDto,
  CreateActivityDto,
  CreateLeadDto,
  CreateOpportunityDto,
  UpdateActivityDto,
  UpdateLeadDto,
  UpdateOpportunityDto,
} from "./dto/crm-next.dto";

@Controller("crm")
@UseGuards(AuthGuard)
export class CrmNextController {
  constructor(private crmNext: CrmNextService) {}

  // ─── Leads ───

  @Get("leads")
  listLeads(
    @CurrentOrg() org: FullOrganization,
    @Query("status") status?: string,
  ): Promise<unknown> {
    return this.crmNext.listLeads(org.id, status);
  }

  @Post("leads")
  createLead(
    @CurrentOrg() org: FullOrganization,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateLeadDto,
  ): Promise<unknown> {
    return this.crmNext.createLead(org.id, user.id, dto);
  }

  @Patch("leads/:id")
  updateLead(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
    @Body() dto: UpdateLeadDto,
  ): Promise<unknown> {
    return this.crmNext.updateLead(org.id, id, dto);
  }

  @Delete("leads/:id")
  deleteLead(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ): Promise<unknown> {
    return this.crmNext.deleteLead(org.id, id);
  }

  @Post("leads/:id/convert")
  convertLead(
    @CurrentOrg() org: FullOrganization,
    @CurrentUser() user: { id: string },
    @Param("id") id: string,
    @Body() dto: ConvertLeadDto,
  ): Promise<unknown> {
    return this.crmNext.convertLead(org.id, user.id, id, dto);
  }

  // ─── Opportunities ───

  @Get("opportunities")
  listOpportunities(
    @CurrentOrg() org: FullOrganization,
    @Query("estagio") estagio?: string,
    @Query("clientId") clientId?: string,
  ): Promise<unknown> {
    return this.crmNext.listOpportunities(org.id, { estagio, clientId });
  }

  @Post("opportunities")
  createOpportunity(
    @CurrentOrg() org: FullOrganization,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateOpportunityDto,
  ): Promise<unknown> {
    return this.crmNext.createOpportunity(org.id, user.id, dto);
  }

  @Patch("opportunities/:id")
  updateOpportunity(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
    @Body() dto: UpdateOpportunityDto,
  ): Promise<unknown> {
    return this.crmNext.updateOpportunity(org.id, id, dto);
  }

  @Delete("opportunities/:id")
  deleteOpportunity(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ): Promise<unknown> {
    return this.crmNext.deleteOpportunity(org.id, id);
  }

  // ─── Activities ───

  @Get("activities")
  listActivities(
    @CurrentOrg() org: FullOrganization,
    @Query("concluida") concluida?: string,
    @Query("clientId") clientId?: string,
  ): Promise<unknown> {
    const parsedConcluida =
      concluida === "true" ? true : concluida === "false" ? false : undefined;
    return this.crmNext.listActivities(org.id, {
      concluida: parsedConcluida,
      clientId,
    });
  }

  @Post("activities")
  createActivity(
    @CurrentOrg() org: FullOrganization,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateActivityDto,
  ): Promise<unknown> {
    return this.crmNext.createActivity(org.id, user.id, dto);
  }

  @Patch("activities/:id")
  updateActivity(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
    @Body() dto: UpdateActivityDto,
  ): Promise<unknown> {
    return this.crmNext.updateActivity(org.id, id, dto);
  }

  @Delete("activities/:id")
  deleteActivity(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ): Promise<unknown> {
    return this.crmNext.deleteActivity(org.id, id);
  }
}
