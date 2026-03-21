import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ActivateAccountDto } from './dto/activate-account.dto';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  login(@Body() data: LoginDto) {
    return this.authService.login(data);
  }

  /** Fluxo 3: pública — ativação após convite (link com ?token=). */
  @Post('activate')
  activate(@Body() data: ActivateAccountDto) {
    return this.authService.activate(data);
  }
}
