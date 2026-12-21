import { Type } from "class-transformer";
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import {
  CLIENT_CONTACT_ROLES,
  CLIENT_TYPES,
  type ClientContactRoleValue,
} from "@atrium/shared";

export class ClientContactInputDto {
  @IsOptional()
  @IsString()
  @IsIn(CLIENT_CONTACT_ROLES)
  role?: ClientContactRoleValue;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;
}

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

  @IsOptional()
  @IsString()
  @MaxLength(200)
  responsavelNome?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  responsavelEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  responsavelTelefone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  responsavelCargo?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClientContactInputDto)
  contacts?: ClientContactInputDto[];
}
