import z from "zod"
import { UnprocessableEntityException } from "../../errors.ts"

export const noteQuerySchema = z.object({
    isArchived: z.stringbool().default(false),
    search: z.string().trim().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    offset: z.coerce.number().int().min(0).default(0)
})

export const noteIdSchema = z.object({
    id: z.coerce.number().int().min(1).max(Math.pow(2, 31) - 1)
})

export const parseNoteId = (id: string | undefined): number => {
    const result = z.safeParse(noteIdSchema, { id })

    if (!result.success) {
        throw new UnprocessableEntityException('Invalid note id', ['id'])
    }

    return result.data.id
}

export const createNoteSchema = z.object({
    title: z.string().trim().min(1).max(30),
    content: z.string().trim().min(1).max(500),
})

export const updateNoteSchema = z.object({
    title: z.string().trim().min(1).max(30).optional(),
    content: z.string().trim().min(1).max(500).optional(),
    isArchived: z.boolean().optional(),
}).superRefine((data, ctx) => {
    const fields = ['isArchived', 'title', 'content'] as const

    if (fields.every(key => data[key] === undefined)) {
        fields.forEach(key => {
            ctx.addIssue({
                code: 'custom',
                path: [key]
            })
        })
    }
})

