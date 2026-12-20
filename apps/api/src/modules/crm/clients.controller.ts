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
import { ClientsService } from "./clients.service";
import { CreateClientDto } from "./dto/create-client.dto";
import { UpdateClientDto } from "./dto/update-client.dto";

@Controller("crm/clients")
@UseGuards(AuthGuard)
export class ClientsController {
  constructor(private clients: ClientsService) {}

  @Get()
  findAll(
    @CurrentOrg() org: FullOrganization,
    @Query("search") search?: string,
  ) {
    return this.clients.findAll(org.id, search);
  }

  @Get(":id")
  findOne(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ) {
    return this.clients.findOne(org.id, id);
  }

  @Post()
  create(
    @CurrentOrg() org: FullOrganization,
    @Body() dto: CreateClientDto,
  ) {
    return this.clients.create(org.id, dto);
  }

  @Patch(":id")
  update(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
    @Body() dto: UpdateClientDto,
  ) {
    return this.clients.update(org.id, id, dto);
  }

  @Delete(":id")
  remove(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ) {
    return this.clients.remove(org.id, id);
  }
}
