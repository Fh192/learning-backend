import type { CreateNoteDto, NoteQueryParams, UpdateNoteDto } from "./notes.dto.ts"
import { prisma } from "../../../prisma/index.ts"
import type { NoteModel } from "../../generated/prisma/models.ts"

export class NotesService {
    async getNotes(params: NoteQueryParams = {}): Promise<NoteModel[]> {
        const notes = await prisma.note.findMany({
            where: {
                title: {
                    contains: params.search,
                    mode: 'insensitive'
                },
                isArchived: {
                    equals: params.isArchived ?? false
                }
            },
            skip: params.offset ?? 0,
            take: params.limit ?? 10,
            orderBy: {
                id: 'asc'
            }
        })

        return notes
    }

    async findNoteById(id: NoteModel['id']): Promise<NoteModel | null> {
        const note = await prisma.note.findUnique({
            where: { id }
        })

        return note
    }

    async createNote(dto: CreateNoteDto): Promise<NoteModel> {
        const note = await prisma.note.create({
            data: { ...dto }
        })

        return note
    }

    async updateNote(id: NoteModel['id'], dto: UpdateNoteDto): Promise<NoteModel> {
        const note = await prisma.note.update({
            data: { ...dto },
            where: { id }
        })

        return note
    }

    async deleteNote(id: NoteModel['id']) {
        await prisma.note.delete({
            where: { id }
        })
    }
}
