import { z } from 'zod';

// Unknown keys (such as "role") are stripped by Zod, so a client can never set them.
export const registerSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8),
});

export type RegisterInput = z.infer<typeof registerSchema>;
