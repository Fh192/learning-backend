import { IsUUID } from "class-validator"

export class TransferOwnershipDto {
    @IsUUID('7')
    currentOwnerId: string

    @IsUUID('7')
    newOwnerId: string
}