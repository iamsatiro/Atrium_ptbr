import { Type } from "class-transformer";
import {
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class SendPortalAccessDto {
  @IsIn(["EMAIL", "WHATSAPP"])
  channel: "EMAIL" | "WHATSAPP";

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  expiresInDays?: number;
}

export class VerifyMagicLinkDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}

export class RequestMagicLinkDto {
  @IsEmail()
  email: string;
}

export class PortalUploadFileDto {
  @IsOptional()
  @IsString()
  requiredDocumentId?: string;

  @IsOptional()
  @IsString()
  parentFileId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  tipoDocumento?: string;
}
