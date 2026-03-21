import { AccessTokenDto } from './dto/access-token.dto';

export abstract class AuthRepository {
  abstract login(email: string, password: string): Promise<AccessTokenDto>;

  /** Fluxo 3: ativação pós-convite (senha + dados opcionais). */
  abstract activateAccount(
    token: string,
    password: string,
    name?: string,
    unitLabel?: string,
  ): Promise<{ email: string }>;
}
