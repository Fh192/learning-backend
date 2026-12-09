import z from "zod";
import { BadRequestException, NotFoundException, UnprocessableEntityException } from "../errors.ts";
import type { Router } from "../router/index.ts";
import type { NotesService } from "../services/notes/notes.service.ts";
import { createNoteSchema, noteQuerySchema, parseNoteId, updateNoteSchema } from "../services/notes/notes.validation.ts";

export function registerNotesRoutes(router: Router, notesService: NotesService) {
    router.get('/notes', async (ctx, next) => {
        const result = z.safeParse(noteQuerySchema, Object.fromEntries(ctx.url.searchParams))

        if (!result.success) {
            throw new BadRequestException('Invalid query parameters')
        }

        ctx.body = await notesService.getNotes(result.data)

        return next()
    })

    router.get('/notes/:id', async (ctx, next) => {
        const id = parseNoteId(ctx.params.id)
        const note = await notesService.findNoteById(id)

        if (!note) {
            throw new NotFoundException(`Note with id '${id}' not found`)
        }

        ctx.body = note

        return next()
    })

    router.post('/notes', async (ctx, next) => {
        const result = z.safeParse(createNoteSchema, ctx.request.body)

        if (!result.success) {
            const fields = result.error.issues.map(issue => issue.path.join("."));
            throw new UnprocessableEntityException(undefined, fields)
        }

        const note = await notesService.createNote(result.data)

        ctx.status = 201
        ctx.res.setHeader('Location', `/notes/${note.id}`)
        ctx.body = note

        return next()
    })


    router.patch('/notes/:id', async (ctx, next) => {
        const result = z.safeParse(updateNoteSchema, ctx.request.body)

        if (!result.success) {
            const fields = result.error.issues.map(issue => issue.path.join("."));
            throw new UnprocessableEntityException(undefined, fields)
        }

        const id = parseNoteId(ctx.params.id)
        const note = await notesService.updateNote(id, result.data)

        ctx.body = note

        return next()
    })

    router.delete('/notes/:id', async (ctx, next) => {
        const id = parseNoteId(ctx.params.id)
        await notesService.deleteNote(id)

        return next()
    })
}
