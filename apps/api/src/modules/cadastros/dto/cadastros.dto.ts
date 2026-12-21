import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from "class-validator";

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export class CreateProjectTagDto {
  @IsString()
  @IsNotEmpty({ message: "Nome da TAG é obrigatório" })
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsString()
  @Matches(HEX_COLOR_REGEX, { message: "Cor deve estar no formato hexadecimal #RRGGBB" })
  color?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateProjectTagDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: "Nome da TAG não pode ser vazio" })
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(HEX_COLOR_REGEX, { message: "Cor deve estar no formato hexadecimal #RRGGBB" })
  color?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class CreateProjectTypeDto {
  @IsString()
  @IsNotEmpty({ message: "Nome do tipo de projeto é obrigatório" })
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateProjectTypeDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: "Nome do tipo de projeto não pode ser vazio" })
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class CreateProjectServiceDto {
  @IsString()
  @IsNotEmpty({ message: "Nome do serviço é obrigatório" })
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateProjectServiceDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: "Nome do serviço não pode ser vazio" })
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
