import { BadRequestException, ConflictException, HttpException, NotFoundException } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client.js";
import { LockAlreadyAcquiredError } from "../../modules/distributed-lock/errors/lock-already-acquired.error.js";

export class ExceptionMapper {
    static map(exception: unknown): HttpException | undefined {
        if (exception instanceof Prisma.PrismaClientKnownRequestError) {
            return this.mapPrismaError(exception)
        }

        if (exception instanceof LockAlreadyAcquiredError) {
            return new ConflictException('Lock already acquired')
        }

        return undefined
    }

    private static mapPrismaError(exception: Prisma.PrismaClientKnownRequestError) {
        switch (exception.code) {
            case 'P2000':
                return new BadRequestException('Value is too long')
            case 'P2002':
                return new ConflictException('Resource already exists')
            case 'P2003':
                return new ConflictException('Foreign key constraint violation')
            case 'P2025':
                return new NotFoundException('Resource not found')
            default:
                return undefined
        }
    }
}