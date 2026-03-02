import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma/prisma.service';
import { CreatePartnerDto } from './dto/create-partner.dto';
import { UpdatePartnerDto } from './dto/update-partner.dto';

@Injectable()
export class PartnersService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createPartnerDto: CreatePartnerDto & { userId: string }) {
    const partner = await this.prismaService.$transaction(async (prisma) => {
      const partner = await prisma.partner.create({
        data: {
          name: createPartnerDto.name,
        },
      });
      await prisma.partnerUser.create({
        data: {
          partnerId: partner.id,
          userId: createPartnerDto.userId,
        },
      });
      return partner;
    });
    return partner;
  }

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
