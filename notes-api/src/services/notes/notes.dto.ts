export interface Note {
    id: number,
    title: string,
    content: string,
    createdAt: string,
    updatedAt: string
}

export interface NoteRow {
    id: number,
    title: string,
    content: string,
    created_at: Date,
    updated_at: Date
}

export type CreateNoteDto = Pick<Note, 'title' | 'content'>
export type UpdateNoteDto = Partial<Pick<Note, 'title' | 'content'>>
