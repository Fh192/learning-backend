import type { CreateNoteDto, Note, UpdateNoteDto } from "./notes.dto.ts"
import { pool } from "../../db/index.ts"

export class NotesService {
    async getNotes(q?: string | null): Promise<Note[]> {
        const { rows } = await pool.query<Note>(`
            SELECT * FROM notes
            ${q ? 'WHERE title ILIKE $1' : ''}
        `, q ? [`%${q}%`] : [])

        return rows
    }

    async findNoteById(id: Note['id']): Promise<Note | undefined> {
        const { rows } = await pool.query<Note>(`
            SELECT * FROM notes
            WHERE id = $1
        `, [id]);

        return rows.at(0)
    }

    async createNote(dto: CreateNoteDto): Promise<Note | undefined> {
        const { rows } = await pool.query<Note>(`
           INSERT INTO notes (title, content)
           VALUES ($1, $2)
           RETURNING *
        `, [dto.title, dto.content]);

        return rows.at(0)
    }

    async updateNote(id: Note['id'], dto: UpdateNoteDto): Promise<Note | undefined> {
        const { rows } = await pool.query<Note>(`
            UPDATE notes
            SET title = ${dto.title ? '$2' : 'title'}, 
                content = ${dto.content ? '$3' : 'content'},
                updated_at = now()
            WHERE id = $1
            RETURNING *
         `, [id, dto.title, dto.content].filter(v => v !== undefined));

        return rows.at(0)
    }

    async deleteNote(id: Note['id']) {
        const { rowCount } = await pool.query<Note>(`
            DELETE FROM notes
            WHERE id = $1
            RETURNING *
         `, [id]);

        return { success: rowCount && rowCount > 0 }
    }
}
