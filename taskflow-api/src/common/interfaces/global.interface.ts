import { AuthenticatedUser } from "../../modules/users/interfaces/authenticated-user.interface.js";

declare global {
    namespace Express {
        interface Request {
            user?: AuthenticatedUser
        }
    }
}