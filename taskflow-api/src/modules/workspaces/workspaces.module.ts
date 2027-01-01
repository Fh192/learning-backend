import { Module } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { WorkspacesController } from './workspaces.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CacheModule } from '../cache/cache.module.js';
import { WorkspaceSubscriber } from './workspace-subscriber.js';
import { PubSubModule } from '../pub-sub/pub-sub.module.js';

@Module({
  controllers: [WorkspacesController],
  providers: [WorkspacesService, WorkspaceSubscriber],
  imports: [PrismaModule, CacheModule, PubSubModule]
})
export class WorkspacesModule { }
