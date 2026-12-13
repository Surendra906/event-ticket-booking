import { Prisma, PrismaClient } from '@prisma/client';
import { AppError } from '../../errors/AppError';

/** JSON shape: Prisma Decimals become plain numbers. */
export const toBookingDto = <T extends { unitPrice: Prisma.Decimal; totalPrice: Prisma.Decimal }>(b: T) => ({
  ...b,
  unitPrice: Number(b.unitPrice),
  totalPrice: Number(b.totalPrice),
});

export class BookingService {
  constructor(private readonly db: PrismaClient) {}

  /**
   * Claims seats with one conditional UPDATE (atomic, row-locked), then inserts the booking.
   * Both writes share a transaction, so a failed insert rolls the seats back.
   */
  book(userId: string, eventId: string, tickets: number) {
    return this.db.$transaction(async (tx) => {
      const now = new Date();
      const claimed = await tx.event.updateMany({
        where: { id: eventId, startsAt: { gt: now }, seatsAvailable: { gte: tickets } },
        data: { seatsAvailable: { decrement: tickets } },
      });
      if (claimed.count === 0) throw await this.whyNotBookable(tx, eventId, now);

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          unitPrice: event.price, // price snapshot at booking time
          totalPrice: event.price.mul(tickets),
        },
      });
    });
  }

  listForUser(userId: string) {
    return this.db.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
      include: { event: { select: { id: true, code: true, name: true, venue: true, startsAt: true } } },
    });
  }
    /**
   * Owner-only cancel before the event starts. The CONFIRMED -> CANCELLED flip is a
   * conditional UPDATE, so racing cancels can claim it only once and seats return only once.
   */
  cancel(userId: string, bookingId: string) {
    return this.db.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: { select: { startsAt: true } } },
      });
      if (!booking) throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      if (booking.userId !== userId) {
        throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own bookings');
      }
      const now = new Date();
      if (booking.event.startsAt <= now) {
        throw new AppError(409, 'EVENT_STARTED', 'Cannot cancel after the event has started');
      }

      const claimed = await tx.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED' },
        data: { status: 'CANCELLED', cancelledAt: now },
      });
      if (claimed.count === 0) {
        throw new AppError(409, 'ALREADY_CANCELLED', 'This booking is already cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      return tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
    });
  }

  /** Only called after the claim failed, to give the client a precise reason. */
  private async whyNotBookable(tx: Prisma.TransactionClient, eventId: string, now: Date) {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) return new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    if (event.startsAt <= now) return new AppError(409, 'EVENT_STARTED', 'This event has already started');
    if (event.seatsAvailable === 0) return new AppError(409, 'SOLD_OUT', 'This event is sold out');
    return new AppError(409, 'NOT_ENOUGH_SEATS', `Only ${event.seatsAvailable} seats left`);
  }
}