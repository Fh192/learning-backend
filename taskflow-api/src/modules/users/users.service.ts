import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserInput } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) { }

    async findOne(id: string) {
        return this.prisma.user.findUniqueOrThrow({
            where: { id },
            omit: {
                passwordHash: true,
            }
        })
    }

    async create(data: CreateUserInput) {
        const email = data.email.trim().toLowerCase()
        return this.prisma.user.create({
            data: {
                ...data,
                email
            },
            omit: {
                passwordHash: true,
            }
        })
    }

    async update(id: string, data: UpdateUserDto) {
        return await this.prisma.user.update({
            where: { id },
            data,
            omit: {
                passwordHash: true,
            }
        })
    }

    async delete(id: string) {
        await this.prisma.user.delete({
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
