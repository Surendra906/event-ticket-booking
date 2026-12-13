import { Router } from 'express';
import { prisma } from '../../db/prisma';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

const controller = new AuthController(new AuthService(prisma));
export const authRouter = Router();
authRouter.post('/register', controller.register);
authRouter.post('/login', controller.login);
