import { Router } from 'express';
import { researchController } from '../controllers/research.controller';
import { authMiddleware } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { researchCreateSchema } from '../schemas/research.schema';

export const researchRoutes = Router();

researchRoutes.use(authMiddleware);
researchRoutes.post('/', validateBody(researchCreateSchema), researchController.startResearch);
researchRoutes.get('/', researchController.listResearches);
researchRoutes.get('/:id', researchController.getResearch);
