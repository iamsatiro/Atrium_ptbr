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
  ): Promise<unknown> {
    return this.clients.findAll(org.id, search);
  }

  @Get("import-template")
  async downloadImportTemplate(@Res() res: Response): Promise<void> {
    const buffer = await this.clients.generateImportTemplate();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="modelo-importacao-clientes.xlsx"',
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.send(buffer);
  }

  @Post("import")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 10 * 1024 * 1024 } }))
  importClients(
    @CurrentOrg() org: FullOrganization,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<unknown> {
    if (!file || !file.buffer) {
      throw new BadRequestException("Arquivo .xlsx é obrigatório.");
    }
    if (!file.originalname.toLowerCase().endsWith(".xlsx")) {
      throw new BadRequestException("Apenas arquivos .xlsx são suportados.");
    }
    return this.clients.importFromXlsx(org.id, file.buffer);
  }

  @Get(":id")
  findOne(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
  ): Promise<unknown> {
    return this.clients.findOne(org.id, id);
  }

  @Post()
  create(
    @CurrentOrg() org: FullOrganization,
    @Body() dto: CreateClientDto,
  ): Promise<unknown> {
    return this.clients.create(org.id, dto);
  }

  @Patch(":id")
  update(
    @CurrentOrg() org: FullOrganization,
    @Param("id") id: string,
    @Body() dto: UpdateClientDto,
  ): Promise<unknown> {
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
