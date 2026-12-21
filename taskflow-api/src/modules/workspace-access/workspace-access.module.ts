import { Module } from '@nestjs/common';
import { WorkspaceAccessService } from './workspace-access.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  providers: [WorkspaceAccessService],
  imports: [PrismaModule],
  exports: [WorkspaceAccessService]
})
export class WorkspaceAccessModule { }
