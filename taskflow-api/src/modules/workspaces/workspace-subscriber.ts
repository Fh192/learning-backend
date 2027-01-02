import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PubSubService } from "../pub-sub/pub-sub.service.js";
import { WorkspaceUpdatedEvent } from "./interfaces/workspace-updated-event.interface.js";

@Injectable()
export class WorkspaceSubscriber implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(WorkspaceSubscriber.name)

    constructor(private readonly pubSub: PubSubService) { }

    async onModuleInit() {
        await this.pubSub.subscribe<WorkspaceUpdatedEvent>('workspace.updated', (payload) => {
            this.logger.log(payload)
        })
    }

    async onModuleDestroy() {
        await this.pubSub.unsubscribe('workspace.updated')
    }
}