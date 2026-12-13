import { Event, Prisma, PrismaClient } from '@prisma/client';
import { AppError } from '../../errors/AppError';
import { CreateEventInput, SearchEventsInput, UpdateEventInput } from './event.schemas';

const prismaCode = (e: unknown) => (e instanceof Prisma.PrismaClientKnownRequestError ? e.code : undefined);
const isFkRestrict = (e: unknown) =>
  prismaCode(e) === 'P2003' ||
  (e instanceof Error && (e.message.includes('23001') || e.message.includes('violates RESTRICT setting')));
const notFound = () => new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
const codeTaken = () => new AppError(409, 'EVENT_CODE_TAKEN', 'An event with this code already exists');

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

  search({ name, venue, category, from, to, minPrice, maxPrice }: SearchEventsInput) {
    const where: Prisma.EventWhereInput = {
      startsAt: from || to ? { gte: from, lte: to } : { gt: new Date() },
      ...(name && { name: { contains: name, mode: 'insensitive' } }),
      ...(venue && { venue: { contains: venue, mode: 'insensitive' } }),
      ...(category && { category }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        price: { gte: minPrice, lte: maxPrice },
      }),
    };
    return this.db.event.findMany({ where, orderBy: { startsAt: 'asc' } });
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

  async addSeats(id: string, seats: number) {
    try {
      return await this.db.event.update({
        where: { id },
        data: { seatsAvailable: { increment: seats } },
      });
    } catch (e) {
      throw prismaCode(e) === 'P2025' ? notFound() : e;
    }
  }

  async remove(id: string) {
    try {
      await this.db.event.delete({ where: { id } });
    } catch (e) {
      if (prismaCode(e) === 'P2025') throw notFound();
      if (isFkRestrict(e)) {
        throw new AppError(409, 'EVENT_HAS_BOOKINGS', 'Cannot delete an event that has bookings');
      }
      throw e;
    }
  }
}
