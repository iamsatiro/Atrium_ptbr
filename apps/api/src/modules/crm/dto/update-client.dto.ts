import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import { CLIENT_TYPES } from "@atrium/shared";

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
}
