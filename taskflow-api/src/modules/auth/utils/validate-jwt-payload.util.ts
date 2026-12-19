import z from "zod";
import { JwtPayload } from "../interfaces/jwt-payload.interface.js";

const jwtPayloadSchema = z.object({
    sub: z.uuidv7(),
    iat: z.int(),
    exp: z.int(),
})

export const validateJwtPayload = (payload: unknown): Promise<JwtPayload> => {
    return z.parseAsync(jwtPayloadSchema, payload)
}