import { Type } from "class-transformer";
import {
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { CLIENT_TYPES } from "@atrium/shared";
import { ClientContactInputDto } from "./create-client.dto";

export class UpdateClientDto {
  @IsOptional()
  @IsString()
  @IsIn(CLIENT_TYPES)
  tipo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  nome?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  cnpj?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  cep?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  logradouro?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  numero?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  complemento?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  bairro?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  responsavelNome?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  responsavelEmail?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  responsavelTelefone?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  responsavelCargo?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClientContactInputDto)
  contacts?: ClientContactInputDto[];
}
