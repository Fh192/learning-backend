import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) { }

    async findOne(id: string) {
        return this.prisma.user.findUniqueOrThrow({
            where: { id }
        })
    }

    async create(data: CreateUserDto) {
        return this.prisma.user.create({ data })
    }

    async update(id: string, data: UpdateUserDto) {
        return await this.prisma.user.update({
            where: { id },
            data,
        })
    }

    async delete(id: string) {
        return this.prisma.user.delete({
            where: { id },
        })
    }

    async getWorkspaces(userId: string) {
        const { memberships } = await this.prisma.user.findUniqueOrThrow({
            where: {
                id: userId
            },
            select: {
                memberships: {
                    select: {
                        role: true,
                        workspace: true
                    },
                }
            },
        })

        return memberships
    }
}
