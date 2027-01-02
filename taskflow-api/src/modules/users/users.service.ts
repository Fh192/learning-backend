import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserInput } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) { }

    private normalizeEmail(email: string): string {
        return email.trim().toLowerCase()
    }

    async findOne(id: string, isMe = false) {
        return this.prisma.user.findUniqueOrThrow({
            where: { id },
            ...(isMe ? {} : {
                select: {
                    id: true,
                    name: true,
                }
            })
        })
    }

    async findForAuth(email: string) {
        return this.prisma.user.findUnique({
            where: { email: this.normalizeEmail(email) },
            select: {
                id: true,
                passwordHash: true
            }
        })
    }

    async exists(id: string): Promise<boolean> {
        const user = await this.prisma.user.findUnique({
            where: { id },
            select: { id: true },
        })

        return user !== null
    }

    async create(data: CreateUserInput) {
        return this.prisma.user.create({
            data: {
                ...data,
                email: this.normalizeEmail(data.email)
            },
        })
    }

    async update(id: string, data: UpdateUserDto) {
        return await this.prisma.user.update({
            where: { id },
            data,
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
