import { Injectable, UnauthorizedException } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import * as argon2 from 'argon2'
import { LoginDto } from './dto/login.dto.js';
import { JwtService } from '@nestjs/jwt';
import { tryCatch } from '../../common/utils/tryCatch.js';


@Injectable()
export class AuthService {
    constructor(
        private readonly jwtService: JwtService,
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

    async login(dto: LoginDto) {
        const user = await this.usersService.findForAuth(dto.email)

        if (!user) {
            throw new UnauthorizedException('Invalid credentials')
        }

        const isCorrectPassword = user.passwordHash && (await argon2.verify(user.passwordHash, dto.password))

        if (!isCorrectPassword) {
            throw new UnauthorizedException('Invalid credentials')
        }

        const accessToken = await this.jwtService.signAsync({
            sub: user.id
        })

        return { accessToken }

    }
}
