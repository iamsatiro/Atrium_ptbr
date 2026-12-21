import { Type } from "class-transformer";
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import {
  CRM_ACTIVITY_TYPES,
  CRM_LEAD_STATUSES,
  CRM_OPPORTUNITY_STAGES,
} from "@atrium/shared";

export class CreateLeadDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nome: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  empresa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  telefone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  origem?: string;

  @IsOptional()
  @IsIn(CRM_LEAD_STATUSES)
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observacoes?: string;
}

export class UpdateLeadDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  nome?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  empresa?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  email?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  telefone?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  origem?: string | null;

  @IsOptional()
  @IsIn(CRM_LEAD_STATUSES)
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observacoes?: string | null;
}

export class ConvertLeadDto {
  @IsOptional()
  @IsBoolean()
  createOpportunity?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  opportunityTitulo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  opportunityValor?: number;
}

export class CreateOpportunityDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  titulo: string;

  @IsOptional()
  @IsString()
  clientId?: string | null;

  @IsOptional()
  @IsString()
  leadId?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  valor?: number | null;

  @IsOptional()
  @IsIn(CRM_OPPORTUNITY_STAGES)
  estagio?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  probabilidade?: number;

  @IsOptional()
  @IsDateString()
  previsaoFechamento?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observacoes?: string | null;
}

export class UpdateOpportunityDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  titulo?: string;

  @IsOptional()
  @IsString()
  clientId?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  valor?: number | null;

  @IsOptional()
  @IsIn(CRM_OPPORTUNITY_STAGES)
  estagio?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  probabilidade?: number;

  @IsOptional()
  @IsDateString()
  previsaoFechamento?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observacoes?: string | null;
}

export class CreateActivityDto {
  @IsOptional()
  @IsIn(CRM_ACTIVITY_TYPES)
  tipo?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  titulo: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descricao?: string;

  @IsOptional()
  @IsDateString()
  dataAgendada?: string;

  @IsOptional()
  @IsString()
  clientId?: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  opportunityId?: string;
}

export class UpdateActivityDto {
  @IsOptional()
  @IsIn(CRM_ACTIVITY_TYPES)
  tipo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  titulo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descricao?: string | null;

  @IsOptional()
  @IsDateString()
  dataAgendada?: string | null;

  @IsOptional()
  @IsBoolean()
  concluida?: boolean;
}
