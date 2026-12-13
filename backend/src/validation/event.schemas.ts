import { z } from 'zod';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

const eventFields = {
  code: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: `Category must be one of: ${CATEGORIES.join(', ')}` }) }),
  startsAt: z.coerce.date({ errorMap: () => ({ message: 'A valid date and time is required' }) }),
  price: z.number().nonnegative('Price cannot be negative'),
  seatsAvailable: z.number().int('Seats must be a whole number').nonnegative('Seats cannot be negative'),
};

export const createEventSchema = z.object(eventFields);

// Every field is optional on update, but any field that is sent must be valid.
export const updateEventSchema = z.object(eventFields).partial();

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

// Query-string values arrive as strings, so numbers and dates are coerced.
export const searchEventsSchema = z.object({
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: eventFields.category.optional(),
  from: z.coerce.date({ errorMap: () => ({ message: '"from" must be a valid date' }) }).optional(),
  to: z.coerce.date({ errorMap: () => ({ message: '"to" must be a valid date' }) }).optional(),
  minPrice: z.coerce.number({ invalid_type_error: 'minPrice must be a number' }).nonnegative().optional(),
  maxPrice: z.coerce.number({ invalid_type_error: 'maxPrice must be a number' }).nonnegative().optional(),
});

export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
