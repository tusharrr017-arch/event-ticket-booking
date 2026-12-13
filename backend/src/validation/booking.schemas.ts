import { z } from 'zod';

const wholeNumberAtLeastOne = (field: string) =>
  z
    .number({ required_error: `${field} is required`, invalid_type_error: `${field} must be a number` })
    .int(`${field} must be a whole number`)
    .min(1, `${field} must be at least 1`);

export const bookTicketsSchema = z.object({ tickets: wholeNumberAtLeastOne('Tickets') });
export const addSeatsSchema = z.object({ seats: wholeNumberAtLeastOne('Seats') });
