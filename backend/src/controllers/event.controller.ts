import { Request, Response } from 'express';
import { createEventSchema, searchEventsSchema, updateEventSchema } from '../validation/event.schemas';
import { eventService } from '../services/event.service';

const idParam = (req: Request) => Number(req.params.id);

export async function list(_req: Request, res: Response) {
  const events = await eventService.listUpcoming();
  res.json({ events });
}

export async function search(req: Request, res: Response) {
  const events = await eventService.search(searchEventsSchema.parse(req.query));
  res.json({ events });
}

export async function create(req: Request, res: Response) {
  const event = await eventService.create(createEventSchema.parse(req.body));
  res.status(201).json({ event });
}

export async function update(req: Request, res: Response) {
  const event = await eventService.update(idParam(req), updateEventSchema.parse(req.body));
  res.json({ event });
}

export async function remove(req: Request, res: Response) {
  await eventService.remove(idParam(req));
  res.status(204).send();
}
