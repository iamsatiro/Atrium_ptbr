import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
import { FileCategory, FileUploader } from "@atrium/database";
import { DOCUMENT_STATUSES, type DocumentStatusValue } from "@atrium/shared";

function toOptionalBoolean(value: unknown): unknown {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return value;
}

export class UploadProjectFileDto {
  @IsOptional()
  @IsEnum(FileCategory)
  categoria?: FileCategory;

  @IsOptional()
  @IsEnum(FileUploader)
  enviadoPor?: FileUploader;

  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  exigeAssinatura?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  revisao?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  tipoDocumento?: string;

  @IsOptional()
  @IsString()
  @IsIn(DOCUMENT_STATUSES)
  statusDocumento?: DocumentStatusValue;

  @IsOptional()
  @IsString()
  requiredDocumentId?: string;

  @IsOptional()
  @IsString()
  parentFileId?: string;
}

export class UpdateFileValidationDto {
  @IsOptional()
  @IsBoolean()
  exigeAssinatura?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  revisao?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  tipoDocumento?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(DOCUMENT_STATUSES)
  statusDocumento?: DocumentStatusValue | null;
}

export class SendFilesForSignatureDto {
  @IsOptional()
  @IsEmail()
  to?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  subject?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;
}
