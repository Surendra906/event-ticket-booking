import { Router } from 'express';
import { prisma } from '../../db/prisma';
import { requireAuth } from '../../middleware/auth';
import { BookingController } from './booking.controller';
import { BookingService } from './booking.service';

const controller = new BookingController(new BookingService(prisma));

export const bookingRouter = Router();
bookingRouter.post('/events/:id/book', requireAuth, controller.book);
bookingRouter.get('/bookings/me', requireAuth, controller.mine);
bookingRouter.post('/bookings/:id/cancel', requireAuth, controller.cancel);