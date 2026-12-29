import TestAgent from "supertest/lib/agent.js";
import { RegisterDto } from "../../src/modules/auth/dto/register.dto.js";
import { LoginDto } from "../../src/modules/auth/dto/login.dto.js";
import { Response } from "supertest";

export const registerAndLogin = async (agent: TestAgent, registerDto: RegisterDto): Promise<Response> => {
    await agent.post('/auth/register').send(registerDto).expect(201)
    return agent.post('/auth/login')
        .set('x-csrf-protection', '1')
        .send<LoginDto>({
            email: registerDto.email,
            password: registerDto.password
        })
        .expect(200)
}