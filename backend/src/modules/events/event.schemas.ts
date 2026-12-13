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

export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({ seats: z.number().int().min(1) });

export const searchEventsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: categorySchema.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice must not exceed maxPrice',
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: 'from must not be after to',
  });

export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
