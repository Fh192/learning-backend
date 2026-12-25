import { Module } from '@nestjs/common';
import { MembershipService } from './membership.service.js';
import { MembershipController } from './membership.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { WorkspaceAccessModule } from '../workspace-access/workspace-access.module.js';

@Module({
  controllers: [MembershipController],
  providers: [MembershipService],
  imports: [
    PrismaModule,
    WorkspaceAccessModule,
  ],
  exports: [MembershipService]
})
export class MembershipModule { }
