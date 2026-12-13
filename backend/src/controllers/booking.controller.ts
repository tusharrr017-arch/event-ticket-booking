import { Request, Response } from 'express';
import { bookTicketsSchema } from '../validation/booking.schemas';
import { bookingService } from '../services/booking.service';

// requireAuth always runs before these handlers, so req.user is set.
const currentUserId = (req: Request) => req.user!.userId;

export async function book(req: Request, res: Response) {
  const { tickets } = bookTicketsSchema.parse(req.body);
  const booking = await bookingService.book(currentUserId(req), Number(req.params.id), tickets);
  res.status(201).json({ booking });
}

export async function listMine(req: Request, res: Response) {
  const bookings = await bookingService.listForUser(currentUserId(req));
  res.json({ bookings });
}

export async function cancel(req: Request, res: Response) {
  const booking = await bookingService.cancel(currentUserId(req), Number(req.params.id));
  res.json({ booking });
}
