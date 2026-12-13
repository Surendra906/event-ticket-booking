import express from 'express';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { bookingRouter } from './modules/bookings/booking.routes';
import { eventRouter } from './modules/events/event.routes';

export const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/events', eventRouter);
app.use('/api', bookingRouter);
app.use(errorHandler);