import { Injectable, UnauthorizedException } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto.js';
import { UsersService } from '../users/users.service.js';
import * as argon2 from 'argon2'
import { LoginDto } from './dto/login.dto.js';
import { JwtService } from '@nestjs/jwt';
import { RefreshDto } from './dto/refresh.dto.js';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { LogoutDto } from './dto/logout.dto.js';
import { Prisma } from '../../generated/prisma/client.js';

const DUMMY_PASSWORD_HASH = '$argon2id$v=19$m=65536,t=3,p=4$WrxRevLIn0ZxbNtAivpy/w$ndoW0boH9CxiCQEcrMP2XLJMLf4dPFB5T2p9eyWexFs'

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
        private readonly usersService: UsersService
    ) { }

    private generateRefreshToken() {
        return randomBytes(32).toString('base64url')
    }

    private hashRefreshToken(token: string) {
        return createHash('sha256').update(token).digest('hex')
    }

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

        if (!isCorrectPassword || !user?.passwordHash) {
            throw new UnauthorizedException('Invalid credentials')
        }

        const accessToken = await this.jwtService.signAsync({ sub: user.id })
        const refreshToken = this.generateRefreshToken()
        const refreshTokenHash = this.hashRefreshToken(refreshToken)

        await this.prisma.session.create({
            data: {
                userId: user.id,
                refreshTokenHash,
            }
        })

        return {
            accessToken,
            refreshToken
        }

    }

    async refresh(dto: RefreshDto) {
        try {
            const refreshToken = this.generateRefreshToken()
            const session = await this.prisma.session.update({
                where: {
                    refreshTokenHash: this.hashRefreshToken(dto.refreshToken),
                    revokedAt: null,
                    expiresAt: {
                        gt: new Date()
                    }
                },
                data: {
                    refreshTokenHash: this.hashRefreshToken(refreshToken)
                },
                select: {
                    userId: true
                }
            })

            const accessToken = await this.jwtService.signAsync({ sub: session.userId })

            return {
                accessToken,
                refreshToken
            }
        } catch (e) {
            if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
                throw new UnauthorizedException()
            }

            throw e
        }

    }

    async logout(dto: LogoutDto) {
        await this.prisma.session.updateMany({
            where: {
                refreshTokenHash: this.hashRefreshToken(dto.refreshToken),
                revokedAt: null
            },
            data: {
                revokedAt: new Date()
            }
        })
    }
}
