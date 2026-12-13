import { Request, Response } from 'express';
import { parseBody } from '../../validation/parseBody';
import { registerSchema } from './auth.schemas';
import { AuthService } from './auth.service';

export class AuthController {
  constructor(private readonly service: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = parseBody(registerSchema, req.body);
    const user = await this.service.register(input);
    res.status(201).json({ user });
  };
}
