import type { CreateNoteDto, Note, NoteRow, UpdateNoteDto } from "./notes.dto.ts"
import { pool } from "../../db/index.ts"
import { escapeLike } from "../../utils/escapeLike.ts"

export class NotesService {
    private mapNotes(rows: NoteRow[]): Note[] {
        return rows.map(({ created_at, updated_at, ...note }) => ({
            ...note,
            createdAt: created_at.toISOString(),
            updatedAt: updated_at.toISOString()
        }))
    }

    async getNotes(q?: string | null): Promise<Note[]> {
        const { rows } = await pool.query<NoteRow>(`
            SELECT * FROM notes
            ${q ? 'WHERE title ILIKE $1' : ''}
            ORDER BY id
        `, q ? [`%${escapeLike(q)}%`] : [])

        return this.mapNotes(rows)
    }

    async findNoteById(id: Note['id']): Promise<Note | undefined> {
        const { rows } = await pool.query<NoteRow>(`
            SELECT * FROM notes
            WHERE id = $1
        `, [id]);

        return this.mapNotes(rows).at(0)
    }

    async createNote(dto: CreateNoteDto): Promise<Note | undefined> {
        const { rows } = await pool.query<NoteRow>(`
           INSERT INTO notes (title, content)
           VALUES ($1, $2)
           RETURNING *
        `, [dto.title, dto.content]);

        return this.mapNotes(rows).at(0)
    }

    async updateNote(id: Note['id'], dto: UpdateNoteDto): Promise<Note | undefined> {
        const { rows } = await pool.query<NoteRow>(`
            UPDATE notes
            SET title = COALESCE($2, title), 
                content = COALESCE($3, content),
                updated_at = NOW()
            WHERE id = $1
            RETURNING *
         `, [id, dto.title ?? null, dto.content ?? null]);

        return this.mapNotes(rows).at(0)
    }

    async deleteNote(id: Note['id']) {
        const { rowCount } = await pool.query<NoteRow>(`
            DELETE FROM notes
            WHERE id = $1
         `, [id]);

        return { success: Boolean(rowCount && rowCount > 0) }
    }
}
