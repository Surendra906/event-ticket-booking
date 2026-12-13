import { Request, Response } from 'express';
import { parseBody } from '../../validation/parseBody';
import { loginSchema, registerSchema } from './auth.schemas';
import { AuthService } from './auth.service';

export class AuthController {
  constructor(private readonly service: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const user = await this.service.register(parseBody(registerSchema, req.body));
    res.status(201).json({ user });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.service.login(parseBody(loginSchema, req.body)));
  };
}
