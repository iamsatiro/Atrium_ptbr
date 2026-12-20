import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { AuthGuard, CurrentOrg } from "../../core";
import type { FullOrganization } from "../../core";
import { ContractsService } from "./contracts.service";
import { CreateContractDto } from "./dto/create-contract.dto";

@Controller("financeiro/contracts")
@UseGuards(AuthGuard)
export class ContractsController {
  constructor(private contracts: ContractsService) {}

  @Get()
  findAll(
    @CurrentOrg() org: FullOrganization,
    @Query("clientId") clientId?: string,
  ) {
    return this.contracts.findAll(org.id, clientId);
  }

  @Post()
  create(
    @CurrentOrg() org: FullOrganization,
    @Body() dto: CreateContractDto,
  ) {
    return this.contracts.create(org.id, dto);
  }
}
