import { applyDecorators, UseGuards } from "@nestjs/common"
import { ApiHeader } from "@nestjs/swagger"
import { CsrfGuard } from "../guards/csrf.guard.js"

export const CsrfProtected = () => {
    return applyDecorators(
        ApiHeader({ name: 'x-csrf-protection', required: true, enum: ['1'] }),
        UseGuards(CsrfGuard)
    )
}