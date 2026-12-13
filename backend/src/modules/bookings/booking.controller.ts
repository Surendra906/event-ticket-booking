import { Request, Response } from 'express';
import { parseBody } from '../../validation/parseBody';
import { bookSchema } from './booking.schema';
import { BookingService, toBookingDto } from './booking.service';

export class BookingController {
  constructor(private readonly service: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const { tickets } = parseBody(bookSchema, req.body);
    const booking = await this.service.book(req.auth!.userId, String(req.params.id), tickets);
    res.status(201).json({ booking: toBookingDto(booking) });
  };

  mine = async (req: Request, res: Response): Promise<void> => {
    const bookings = await this.service.listForUser(req.auth!.userId);
    res.json({ bookings: bookings.map(toBookingDto) });
  };
    cancel = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.service.cancel(req.auth!.userId, String(req.params.id));
    res.json({ booking: toBookingDto(booking) });
  };
}