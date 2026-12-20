import { Transform } from "class-transformer";
import { IsBoolean, IsEnum, IsObject, IsOptional } from "class-validator";
import { FileCategory, FileUploader } from "@atrium/database";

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
}

export class UpdateFileValidationDto {
  @IsOptional()
  @IsBoolean()
  exigeAssinatura?: boolean;

  @IsOptional()
  @IsBoolean()
  assinaturaValida?: boolean | null;

  @IsOptional()
  @IsObject()
  relatorioValidacao?: Record<string, unknown> | null;
}
