import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ActivateAccountDto {
  @IsString()
  @MinLength(1, { message: 'Token de ativação é obrigatório' })
  token: string;

  @IsString()
  @MinLength(8, { message: 'Senha deve ter ao menos 8 caracteres' })
  @MaxLength(128)
  password: string;

  /** Confirmação / ajuste do nome na ativação */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  /** Apartamento / casa — confirmação na ativação */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  unitLabel?: string;
}
