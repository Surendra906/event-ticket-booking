import { Event, Prisma, PrismaClient } from '@prisma/client';
import { AppError } from '../../errors/AppError';
import { CreateEventInput, UpdateEventInput } from './event.schema';

const prismaCode = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError ? e.code : undefined;
const isEventHasBookingsError = (e: unknown) =>
  prismaCode(e) === 'P2003' ||
  (e instanceof Prisma.PrismaClientUnknownRequestError &&
    /code:\s*["']23001["']/.test(e.message) &&
    e.message.includes('Booking_eventId_fkey'));
const notFound = () => new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
const codeTaken = () => new AppError(409, 'EVENT_CODE_TAKEN', 'An event with this code already exists');

/** JSON shape: Prisma Decimal becomes a plain number. */
export const toEventDto = (event: Event) => ({ ...event, price: Number(event.price) });

export class EventService {
  constructor(private readonly db: PrismaClient) {}

  async create(input: CreateEventInput) {
    try {
      return await this.db.event.create({ data: input });
    } catch (e) {
      throw prismaCode(e) === 'P2002' ? codeTaken() : e;
    }
  }

  listUpcoming() {
    return this.db.event.findMany({
      where: { startsAt: { gt: new Date() } },
      orderBy: { startsAt: 'asc' },
    });
  }

  async update(id: string, input: UpdateEventInput) {
    try {
      return await this.db.event.update({ where: { id }, data: input });
    } catch (e) {
      if (prismaCode(e) === 'P2025') throw notFound();
      if (prismaCode(e) === 'P2002') throw codeTaken();
      throw e;
    }
  }

  /** The FK (onDelete: Restrict) is the source of truth for "has bookings". */
  async remove(id: string) {
    try {
      await this.db.event.delete({ where: { id } });
    } catch (e) {
      if (prismaCode(e) === 'P2025') throw notFound();
      if (isEventHasBookingsError(e)) {
        throw new AppError(409, 'EVENT_HAS_BOOKINGS', 'Cannot delete an event that has bookings');
      }
      throw e;
    }
  }
}
