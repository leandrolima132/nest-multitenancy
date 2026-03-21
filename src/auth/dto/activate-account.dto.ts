export class ActivateAccountDto {
  token: string;
  password: string;
  /** Confirmação / ajuste do nome na ativação */
  name?: string;
  /** Apartamento / casa — confirmação na ativação */
  unitLabel?: string;
}
