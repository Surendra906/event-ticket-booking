import { z } from 'zod';

export const categorySchema = z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']);

export const createEventSchema = z.object({
  code: z.string().trim().min(1),
  name: z.string().trim().min(1),
  venue: z.string().trim().min(1),
  category: categorySchema,
  startsAt: z.coerce.date(),
  price: z.number().nonnegative(),
  seatsAvailable: z.number().int().nonnegative(),
});
export type CreateEventInput = z.infer<typeof createEventSchema>;

// Seats are changed only by add-seats, booking and cancel, never by PUT.
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });
export type UpdateEventInput = z.infer<typeof updateEventSchema>;