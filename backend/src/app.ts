import express from 'express';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { eventRouter } from './modules/events/event.routes';

export const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/events', eventRouter);
app.use(errorHandler);