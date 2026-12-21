import { Type } from "class-transformer";
import {
  IsArray,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { INSTALLMENT_STATUSES, MAX_FILE_SIZE_BYTES } from "@atrium/shared";
import type { Response } from "express";
import {
  AuthGuard,
  contentDisposition,
  CurrentMember,
  CurrentOrg,
  TempFileInterceptor,
} from "../../core";
import type { FullOrganization, OrgMember } from "../../core";
import { ProjectContractBillingService } from "./project-contract-billing.service";

export class InstallmentItemDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  descricao: string;

  @IsDateString()
  vencimento: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  valor: number;

  @IsOptional()
  @IsIn(INSTALLMENT_STATUSES)
  status?: string;
}

export class UpdateContractBillingDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  pagamentoValorTotal?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  pagamentoCondicoes?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InstallmentItemDto)
  installments?: InstallmentItemDto[];
}

@Controller("projetos/:projectId/contract-billing")
@UseGuards(AuthGuard)
export class ProjectContractBillingController {
  constructor(private service: ProjectContractBillingService) {}

  @Get()
  async get(
    @CurrentOrg() org: FullOrganization,
    @CurrentMember() member: OrgMember,
    @Param("projectId") projectId: string,
  ): Promise<unknown> {
    await this.service.assertAccess(org.id, member, false);
    return this.service.getForProject(org.id, projectId);
  }

  @Patch()
  async update(
    @CurrentOrg() org: FullOrganization,
    @CurrentMember() member: OrgMember,
    @Param("projectId") projectId: string,
    @Body() dto: UpdateContractBillingDto,
  ): Promise<unknown> {
    await this.service.assertAccess(org.id, member, true);
    return this.service.updateForProject(org.id, projectId, dto);
  }

  @Post("contract-pdf")
  @UseInterceptors(TempFileInterceptor("file", MAX_FILE_SIZE_BYTES))
  async uploadPdf(
    @CurrentOrg() org: FullOrganization,
    @CurrentMember() member: OrgMember,
    @Param("projectId") projectId: string,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<unknown> {
    await this.service.assertAccess(org.id, member, true);
    return this.service.uploadContractPdf(org.id, projectId, file);
  }

  @Get("contract-pdf")
  async downloadPdf(
    @CurrentOrg() org: FullOrganization,
    @CurrentMember() member: OrgMember,
    @Param("projectId") projectId: string,
    @Res() res: Response,
  ) {
    await this.service.assertAccess(org.id, member, false);
    const { body, fileName } = await this.service.downloadContractPdf(
      org.id,
      projectId,
    );
    res.setHeader("Content-Disposition", contentDisposition(fileName, "attachment"));
    res.setHeader("Content-Type", "application/pdf");
    body.pipe(res);
  }
}
