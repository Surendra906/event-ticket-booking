import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';
import { AppError } from '../../errors/AppError';
import { RegisterInput } from './auth.schemas';

const BCRYPT_ROUNDS = 10;

export class AuthService {
  constructor(private readonly db: PrismaClient) {}

  /** Creates a regular USER. The role is never taken from input; the DB default applies. */
  async register({ name, email, password }: RegisterInput) {
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    try {
      return await this.db.user.create({
        data: { name, email, passwordHash },
        select: { id: true, name: true, email: true, role: true },
      });
    } catch (error) {
      // The unique index on email is the source of truth, so concurrent sign-ups can't both win.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
      }
      throw error;
    }
  }
}
