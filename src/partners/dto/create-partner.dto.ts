import {
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreatePartnerDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  /** Módulos ativos do condomínio (JSON no banco) */
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  activeModules?: string[];
}
