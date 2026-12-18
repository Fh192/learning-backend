import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { UsersModule } from '../users/users.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService],
  imports: [PrismaModule, UsersModule]
})
export class AuthModule { }
