import { Request, Response } from 'express';
import { parseBody } from '../../validation/parseBody';
import { createEventSchema, updateEventSchema } from './event.schema';
import { EventService, toEventDto } from './event.service';

export class EventController {
  constructor(private readonly service: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.service.create(parseBody(createEventSchema, req.body));
    res.status(201).json({ event: toEventDto(event) });
  };

  list = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.service.listUpcoming();
    res.json({ events: events.map(toEventDto) });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const event = await this.service.update(String(req.params.id), parseBody(updateEventSchema, req.body));
    res.json({ event: toEventDto(event) });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.remove(String(req.params.id));
    res.status(204).send();
  };
}