import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsDefined,
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export class FirstTenantAdminDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsEmail({}, { message: 'E-mail do primeiro admin inválido' })
  email: string;

  /** Formato E.164, ex.: "+5511999998888". Obrigatório para envio via WhatsApp. */
  @IsString()
  @Matches(E164_REGEX, {
    message: 'Telefone deve estar em formato E.164 (ex.: +5511999998888)',
  })
  phone: string;
}

export class CreateTenantDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  /** Ex.: ["reservations", "visitors", "events"] */
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  activeModules?: string[];

  @IsDefined()
  @ValidateNested()
  @Type(() => FirstTenantAdminDto)
  firstAdmin: FirstTenantAdminDto;
}
