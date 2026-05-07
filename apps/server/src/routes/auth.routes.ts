import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { authCredentialsSchema, authRegisterSchema } from '../schemas/auth.schema';

export const authRoutes = Router();

authRoutes.post('/register', validateBody(authRegisterSchema), authController.register);
authRoutes.post('/login', validateBody(authCredentialsSchema), authController.login);
authRoutes.post('/refresh', authController.refresh);
authRoutes.post('/logout', authController.logout);
authRoutes.post('/logout-all', authMiddleware, authController.logoutAll);
authRoutes.get('/me', authMiddleware, authController.me);
