import type { NoteModel } from "../../generated/prisma/models"

export interface NoteQueryParams {
    isArchived?: NoteModel['isArchived']
    search?: NoteModel['title']
    limit?: number
    offset?: number
}

export type CreateNoteDto = Pick<NoteModel, 'title' | 'content'>
export type UpdateNoteDto = Partial<Pick<NoteModel, 'title' | 'content' | 'isArchived'>>
