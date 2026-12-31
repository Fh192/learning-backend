import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto.js';
import { UsersService } from '../users/users.service.js';
import * as argon2 from 'argon2'
import { LoginDto } from './dto/login.dto.js';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { SessionsService } from '../sessions/sessions.service.js';
import { ConfigService } from '@nestjs/config';
import { Session } from '../sessions/interfaces/session.interface.js';
import { tryCatch } from '../../common/utils/tryCatch.js';

const DUMMY_PASSWORD_HASH = '$argon2id$v=19$m=65536,t=3,p=4$WrxRevLIn0ZxbNtAivpy/w$ndoW0boH9CxiCQEcrMP2XLJMLf4dPFB5T2p9eyWexFs'

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name)
    private readonly ttl: number

    constructor(
        private readonly jwtService: JwtService,
        private readonly usersService: UsersService,
        private readonly sessionsService: SessionsService,
        configService: ConfigService
    ) {
        this.ttl = configService.getOrThrow<number>('REFRESH_TOKEN_TTL')
    }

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

        this.logger.log({ userId: user.id }, 'User registered')
    }

    async login(dto: LoginDto) {
        const user = await this.usersService.findForAuth(dto.email)
        const isCorrectPassword = await argon2.verify(user?.passwordHash ?? DUMMY_PASSWORD_HASH, dto.password)

        if (!isCorrectPassword || !user?.passwordHash) {
            this.logger.warn({ userId: user?.id }, 'Login failed. Invalid credentials')
            throw new UnauthorizedException('Invalid credentials')
        }

        const accessToken = await this.jwtService.signAsync({ sub: user.id })
        const refreshToken = this.generateRefreshToken()
        const refreshTokenHash = this.hashRefreshToken(refreshToken)
        const session = {
            userId: user.id,
            expiresAt: Date.now() + this.ttl * 1000
        } satisfies Session

        await this.sessionsService.create(refreshTokenHash, session)

        this.logger.log({ userId: session.userId }, 'User logged in')

        return {
            accessToken,
            refreshToken,
            expiresAt: new Date(session.expiresAt)
        }
    }

    async refresh(refreshToken?: string) {
        if (!refreshToken) throw new UnauthorizedException()

        const refreshTokenHash = this.hashRefreshToken(refreshToken)
        const session = await this.sessionsService.find(refreshTokenHash)

        if (!session) {
            throw new UnauthorizedException()
        }

        const userExists = await this.usersService.exists(session.userId)

        if (!userExists) {
            throw new UnauthorizedException()
        }

        const newRefreshToken = this.generateRefreshToken()
        const newRefreshTokenHash = this.hashRefreshToken(newRefreshToken)

        const success = await this.sessionsService.rotate(
            refreshTokenHash,
            newRefreshTokenHash
        )

        if (!success) {
            throw new UnauthorizedException()
        }

        const accessToken = await this.jwtService.signAsync({ sub: session.userId })

        this.logger.debug({ userId: session.userId }, 'Session refreshed')

        return {
            accessToken,
            refreshToken: newRefreshToken,
            expiresAt: new Date(session.expiresAt)
        }
    }

    async logout(refreshToken?: string) {
        if (!refreshToken) return

        await this.sessionsService.revoke(
            this.hashRefreshToken(refreshToken)
        )
    }
}
