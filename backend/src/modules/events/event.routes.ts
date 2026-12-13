import { Router } from 'express';
import { prisma } from '../../db/prisma';
import { requireAuth, requireRole } from '../../middleware/auth';
import { EventController } from './event.controller';
import { EventService } from './event.service';

const controller = new EventController(new EventService(prisma));

export const eventRouter = Router();
eventRouter.use(requireAuth);
eventRouter.get('/', controller.list);
eventRouter.post('/', requireRole('ADMIN'), controller.create);
eventRouter.put('/:id', requireRole('ADMIN'), controller.update);
eventRouter.delete('/:id', requireRole('ADMIN'), controller.remove);