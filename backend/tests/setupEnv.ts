import dotenv from 'dotenv';
import { assertTestDatabase } from './helpers/assertTestDatabase';

dotenv.config({ path: '.env.test' });
process.env.NODE_ENV = 'test';
assertTestDatabase(process.env.DATABASE_URL);
