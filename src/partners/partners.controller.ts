import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard, Roles, RolesGuard, UserRoles } from '../shared/guards';
import { TenantInterceptor } from '../shared/tenant/tenant.interceptor';
import { UpdatePartnerDto } from './dto/update-partner.dto';
import { PartnersService } from './partners.service';

/**
 * Consulta e manutenção de condomínios (tenants).
 * Criação de novo condomínio + 1º admin: POST /platform/tenants (super-admin).
 */
@Controller('partners')
@UseGuards(AuthGuard, RolesGuard)
@UseInterceptors(TenantInterceptor)
@Roles(UserRoles.SUPER_ADMIN, UserRoles.ADMINISTRADOR)
export class PartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Get()
  @Roles(UserRoles.SUPER_ADMIN)
  findAll() {
    return this.partnersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.partnersService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updatePartnerDto: UpdatePartnerDto) {
    return this.partnersService.update(id, updatePartnerDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.partnersService.remove(id);
  }
}
