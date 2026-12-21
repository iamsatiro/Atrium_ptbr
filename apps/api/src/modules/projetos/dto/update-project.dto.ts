import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";
import { TemplateType } from "@atrium/database";

export class UpdateProjectDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  titulo?: string;

  @IsOptional()
  @IsString()
  clientId?: string;

  @IsOptional()
  @IsString()
  contractId?: string | null;

  @IsOptional()
  @IsString()
  projectTypeId?: string | null;

  @IsOptional()
  @IsString()
  responsibleUserId?: string | null;

  @IsOptional()
  @IsEnum(TemplateType)
  templateType?: TemplateType;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  internalStatus?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  clientStatus?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  numeroProcessoAtual?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  processoAnterior?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  classificacao?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  lotacao?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  pavimentos?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  altura?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  area?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  cargaIncendio?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  valorDae?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  riscosEspeciais?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  observacoes?: string | null;

  @IsOptional()
  @IsBoolean()
  sameAddressAsClient?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  edificacaoCep?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  edificacaoLogradouro?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  edificacaoNumero?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  edificacaoComplemento?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  edificacaoBairro?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  serviceIds?: string[];

  @IsOptional()
  @IsArray()
  servicosSelecionados?: string[];

  @IsOptional()
  @IsObject()
  datasCBMSE?: Record<string, string | null>;
}
