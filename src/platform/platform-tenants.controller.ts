import {
  Body,
  Controller,
  Delete,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, Roles, RolesGuard, UserRoles } from '../shared/guards';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { PlatformTenantsService } from './platform-tenants.service';

/**
 * Painel global (super-admin): provisionamento de condomínio (tenant) + convite do 1º admin.
 */
@Controller('platform/tenants')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRoles.SUPER_ADMIN)
export class PlatformTenantsController {
  constructor(
    private readonly platformTenantsService: PlatformTenantsService,
  ) {}

  @Post()
  provision(@Body() dto: CreateTenantDto) {
    return this.platformTenantsService.provisionTenant(dto);
  }

  @Delete(':id')
  deleteTenant(@Param('id') id: string) {
    return this.platformTenantsService.deleteTenant(id);
  }
}
