import { Module } from '@nestjs/common';
import { ProjectsService } from './projects.service.js';
import { ProjectsController } from './projects.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { WorkspaceAccessModule } from '../workspace-access/workspace-access.module.js';

@Module({
  controllers: [ProjectsController],
  providers: [ProjectsService],
  imports: [PrismaModule, WorkspaceAccessModule]
})
export class ProjectsModule { }
