import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRoles } from '../../../shared/guards/user-roles';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export class InviteMemberDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsEmail({}, { message: 'E-mail inválido' })
  email: string;

  /** Formato E.164, ex.: "+5511999998888". Obrigatório para envio via WhatsApp. */
  @IsOptional()
  @IsString()
  @Matches(E164_REGEX, {
    message: 'Telefone deve estar em formato E.164 (ex.: +5511999998888)',
  })
  phone?: string;

  @IsArray()
  @ArrayNotEmpty({ message: 'Pelo menos um papel deve ser informado' })
  @ArrayUnique()
  @IsEnum(UserRoles, { each: true, message: 'Papel inválido' })
  roles: UserRoles[];

  /** Unidade sugerida; o usuário pode confirmar/ajustar na ativação */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  unitLabel?: string;
}
