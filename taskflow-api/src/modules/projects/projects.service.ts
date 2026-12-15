import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string) {
    return this.prisma.project.findUniqueOrThrow({
      where: { id },
    });
  }

  async create(data: CreateProjectDto) {
    return this.prisma.project.create({ data });
  }

  async update(id: string, data: UpdateProjectDto) {
    return await this.prisma.project.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    await this.prisma.project.delete({
      where: { id },
    });

    return { success: true };
  }
}
