import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto.js';
import { UsersService } from '../users/users.service.js';
import * as argon2 from 'argon2'
import { LoginDto } from './dto/login.dto.js';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';

const DUMMY_PASSWORD_HASH = '$argon2id$v=19$m=65536,t=3,p=4$WrxRevLIn0ZxbNtAivpy/w$ndoW0boH9CxiCQEcrMP2XLJMLf4dPFB5T2p9eyWexFs'

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name)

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

        const user = await this.usersService.create({
            email: dto.email,
            name: dto.name,
            passwordHash: hash
        })

        this.logger.log('User registered', {
            userId: user.id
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

        const session = await this.prisma.session.create({
            data: {
                userId: user.id,
                refreshTokenHash,
            },
            select: {
                expiresAt: true,
                userId: true
            }
        })

        this.logger.log('User logged in', {
            userId: session.userId
        })

        return {
            accessToken,
            refreshToken,
            expiresAt: session.expiresAt
        }
    }

    async refresh(refreshToken?: string) {
        try {
            if (!refreshToken) throw new UnauthorizedException()

            const newRefreshToken = this.generateRefreshToken()
            const session = await this.prisma.session.update({
                where: {
                    refreshTokenHash: this.hashRefreshToken(refreshToken),
                    revokedAt: null,
                    expiresAt: {
                        gt: new Date()
                    }
                },
                data: {
                    refreshTokenHash: this.hashRefreshToken(newRefreshToken)
                },
                select: {
                    userId: true,
                    expiresAt: true
                }
            })

            const accessToken = await this.jwtService.signAsync({ sub: session.userId })

            this.logger.debug('Session refreshed', {
                userId: session.userId
            })

            return {
                accessToken,
                refreshToken: newRefreshToken,
                expiresAt: session.expiresAt
            }
        } catch (e) {
            if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
                throw new UnauthorizedException()
            }

            throw e
        }

    }

    async logout(refreshToken?: string) {
        if (!refreshToken) return

        const [session] = await this.prisma.session.updateManyAndReturn({
            where: {
                refreshTokenHash: this.hashRefreshToken(refreshToken),
                revokedAt: null
            },
            data: {
                revokedAt: new Date()
            },
            select: {
                userId: true
            }
        })

        this.logger.log('Session revoked', {
            userId: session.userId
        })
    }
}
