import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string) {
    return this.prisma.workspace.findUniqueOrThrow({
      where: { id },
    });
  }

  async create(data: CreateWorkspaceDto) {
    return this.prisma.workspace.create({ data });
  }

  async update(id: string, data: UpdateWorkspaceDto) {
    return await this.prisma.workspace.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    await this.prisma.workspace.delete({
      where: { id },
    });

    return { success: true };
  }
}
