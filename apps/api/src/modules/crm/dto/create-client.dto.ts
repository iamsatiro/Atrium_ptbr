import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";
import { CLIENT_TYPES } from "@atrium/shared";

export class CreateClientDto {
  @IsOptional()
  @IsString()
  @IsIn(CLIENT_TYPES)
  tipo?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nome: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  cnpj?: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  cep?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  logradouro?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  numero?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  complemento?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  bairro?: string;
}
