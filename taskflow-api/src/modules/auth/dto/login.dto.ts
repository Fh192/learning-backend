import { ApiProperty } from "@nestjs/swagger"
import { IsEmail, IsNotEmpty, IsString, Length } from "class-validator"

export class LoginDto {
    @ApiProperty({
        example: 'example@example.com'
    })
    @IsEmail()
    email: string

    @ApiProperty({
        example: 'Fi;6tOB:7=3C'
    })
    @IsString()
    @IsNotEmpty()
    @Length(8, 32)
    password: string
}