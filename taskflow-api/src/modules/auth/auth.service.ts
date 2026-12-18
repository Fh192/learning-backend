import { Injectable, UnauthorizedException } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto.js';
import { UsersService } from '../users/users.service.js';
import * as argon2 from 'argon2'
import { LoginDto } from './dto/login.dto.js';
import { JwtService } from '@nestjs/jwt';

const DUMMY_PASSWORD_HASH = '$argon2id$v=19$m=65536,t=3,p=4$WrxRevLIn0ZxbNtAivpy/w$ndoW0boH9CxiCQEcrMP2XLJMLf4dPFB5T2p9eyWexFs'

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
        const isCorrectPassword = await argon2.verify(user?.passwordHash ?? DUMMY_PASSWORD_HASH, dto.password)

        if (!isCorrectPassword || !user) {
            throw new UnauthorizedException('Invalid credentials')
        }

        const accessToken = await this.jwtService.signAsync({
            sub: user.id
        })

        return { accessToken }

    }
}
