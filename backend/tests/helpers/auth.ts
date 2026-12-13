import jwt from 'jsonwebtoken';
import { User } from '@prisma/client';

/** Builds an Authorization header the same way the login service signs tokens. */
export const bearer = (user: Pick<User, 'id' | 'role'>) =>
  `Bearer ${jwt.sign({ role: user.role }, process.env.JWT_SECRET as string, {
    subject: user.id,
    expiresIn: '1h',
  })}`;
