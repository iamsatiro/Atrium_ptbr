import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import type { AccessLevel } from "@atrium/shared";

export class CreateAccessGroupDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;

  @IsObject()
  permissions: Record<string, AccessLevel>;
}

export class UpdateAccessGroupDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string | null;

  @IsOptional()
  @IsObject()
  permissions?: Record<string, AccessLevel>;
}

export class CreateOrgUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsIn(["admin", "member"])
  role?: "admin" | "member";

  @IsOptional()
  @IsIn(["GROUP", "INDIVIDUAL"])
  accessMode?: "GROUP" | "INDIVIDUAL";

  @IsOptional()
  @IsString()
  groupId?: string | null;

  @IsOptional()
  @IsObject()
  customPermissions?: Record<string, AccessLevel> | null;
}

export class UpdateMemberAccessDto {
  @IsOptional()
  @IsIn(["owner", "admin", "member"])
  role?: "owner" | "admin" | "member";

  @IsOptional()
  @IsIn(["GROUP", "INDIVIDUAL"])
  accessMode?: "GROUP" | "INDIVIDUAL";

  @IsOptional()
  @IsString()
  groupId?: string | null;

  @IsOptional()
  @IsObject()
  customPermissions?: Record<string, AccessLevel> | null;
}
