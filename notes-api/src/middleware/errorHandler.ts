import { HttpException, InternalServerErrorException, NotFoundException } from "../errors.ts";
import { Prisma } from "../generated/prisma/client.ts";
import type { Middleware } from "./compose.ts";


const prismaErrorToHttpException = (err: Prisma.PrismaClientKnownRequestError): HttpException => {
    if (err.code === 'P2025') {
        return new NotFoundException()
    }

    return new InternalServerErrorException()
}

const errorToHttpException = (err: unknown): HttpException => {
    if (err instanceof HttpException) {
        return err
    }

    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        return prismaErrorToHttpException(err)
    }

    return new InternalServerErrorException()
}

export const errorHandler: Middleware = async (ctx, next) => {
    try {
        await next()
    } catch (e) {
        const error = errorToHttpException(e)

        if (error instanceof InternalServerErrorException) {
            console.error(e)
        }

        ctx.status = error.code
        ctx.body = {
            error: {
                code: error.code,
                message: error.message,
                details: error.details
            }
        }
    }
}
