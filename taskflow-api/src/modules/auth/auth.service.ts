import { Injectable } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import * as argon2 from 'argon2'


@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly usersService: UsersService
    ) { }

    async register(dto: RegisterDto) {
        const hash = await argon2.hash(dto.password)

        await this.usersService.create({
            email: dto.email,
            name: dto.name,
            passwordHash: hash
        })
    }
}
