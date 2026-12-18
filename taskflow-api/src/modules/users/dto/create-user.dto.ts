import { UserCreateInput } from "../../../generated/prisma/models.js"

export type CreateUserInput = Pick<UserCreateInput, 'email' | 'name' | 'passwordHash'>
