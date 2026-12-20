import { Type } from "class-transformer";
import {
  IsArray,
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
  @IsArray()
  servicosSelecionados?: string[];

  @IsOptional()
  @IsObject()
  datasCBMSE?: Record<string, string | null>;
}
