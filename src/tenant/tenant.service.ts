import { Injectable } from '@nestjs/common';
import { Partner } from '../../generated/prisma/client';

@Injectable()
export class TenantService {
  private tenant: Partner;

  setTenant(tenant: Partner) {
    this.tenant = tenant;
  }

  getTenant() {
    return this.tenant;
  }
}
