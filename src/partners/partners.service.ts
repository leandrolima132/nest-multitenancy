import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma/prisma.service';
import { UpdatePartnerDto } from './dto/update-partner.dto';

@Injectable()
export class PartnersService {
  constructor(private readonly prismaService: PrismaService) {}

  findAll() {
    return this.prismaService.partner.findMany();
  }

  findOne(id: string) {
    return this.prismaService.partner.findUnique({
      where: { id },
    });
  }

  update(id: string, updatePartnerDto: UpdatePartnerDto) {
    return this.prismaService.partner.update({
      where: { id },
      data: updatePartnerDto,
    });
  }

  remove(id: string) {
    return this.prismaService.partner.delete({
      where: { id },
    });
  }
}
