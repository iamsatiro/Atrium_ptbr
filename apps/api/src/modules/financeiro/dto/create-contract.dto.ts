import { Type } from "class-transformer";
import { IsDateString, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { CONTRACT_STATUSES } from "@atrium/shared";

export class CreateContractDto {
  @IsString()
  @IsNotEmpty()
  clientId: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  valor: number;

  @IsDateString()
  dataContrato: string;

  @IsOptional()
  @IsString()
  @IsIn(CONTRACT_STATUSES)
  status?: string;
}
