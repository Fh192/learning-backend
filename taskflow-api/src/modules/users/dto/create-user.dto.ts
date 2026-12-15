import { IsEmail, IsString, Length } from "class-validator"

export class CreateUserDto {
    @IsEmail()
    email: string

    @IsString()
    @Length(1, 50)
    name: string
}