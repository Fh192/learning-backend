import { IsEmail, IsNotEmpty, IsString, Length, Matches } from "class-validator";

export class RegisterDto {
    @IsEmail()
    email: string

    @IsString()
    @IsNotEmpty()
    @Length(8, 32)
    password: string

    @IsString()
    @Length(1, 50)
    name: string
}