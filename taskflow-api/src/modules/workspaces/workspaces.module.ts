import { Module } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { WorkspacesController } from './workspaces.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  controllers: [WorkspacesController],
  providers: [WorkspacesService],
  imports: [PrismaModule]
})
export class WorkspacesModule { }
