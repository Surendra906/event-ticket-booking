import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma, PrismaClient } from '@prisma/client';
import { jwtSecret } from '../../config/env';
import { AppError } from '../../errors/AppError';
import { LoginInput, RegisterInput } from './auth.schemas';

const BCRYPT_ROUNDS = 10;
// Compared against when the email is unknown, so both failure paths take similar time.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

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
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
      }
      throw error;
    }
  }

  /** Verifies credentials and issues a 1-day JWT (sub = user id, role claim). */
  async login({ email, password }: LoginInput) {
    const user = await this.db.user.findUnique({ where: { email } });
    const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !matches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }
    const token = jwt.sign({ role: user.role }, jwtSecret(), {
      subject: user.id,
      expiresIn: '1d',
    });
    return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
  }
}
