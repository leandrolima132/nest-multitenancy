import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma/prisma.service';
import { TenantService } from '../shared/tenant/tenant.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@Injectable()
export class EventsService {
  constructor(
    private readonly prismaService: PrismaService,
    private tenantService: TenantService,
  ) {}

  async create(createEventDto: CreateEventDto) {
    return await this.prismaService.event.create({
      data: {
        name: createEventDto.name,
        description: createEventDto.description,
        date: new Date(createEventDto.date),
        partnerId: this.tenantService.getTenant().id,
      },
    });
  }

  findAll() {
    return this.prismaService.event.findMany({
      where: {
        partnerId: this.tenantService.getTenant().id,
      },
    });
  }

  findOne(id: string) {
    return this.prismaService.event.findUnique({
      where: {
        id,
        partnerId: this.tenantService.getTenant().id,
      },
    });
  }

  update(id: string, updateEventDto: UpdateEventDto) {
    return this.prismaService.event.update({
      where: {
        id,
        partnerId: this.tenantService.getTenant().id,
      },
      data: updateEventDto,
    });
  }

  remove(id: string) {
    return this.prismaService.event.delete({
      where: {
        id,
        partnerId: this.tenantService.getTenant().id,
      },
    });
  }
}
