import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationType } from '../../generated/prisma/enums.js';

@Injectable()
export class NotificationsService {
    constructor(private readonly prisma: PrismaService) { }

    async createTaskAssignedNotification(
        eventId: string,
        taskId: string,
        userId: string,
    ): Promise<void> {
        await this.prisma.notification.createMany({
            data: [
                {
                    type: NotificationType.TASK_ASSIGNED,
                    eventId,
                    taskId,
                    userId
                }
            ],
            skipDuplicates: true
        })
    }
}
