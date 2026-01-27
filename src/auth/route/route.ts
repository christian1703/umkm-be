import express from 'express';
import { login } from '../controller/login';
import { changePassword } from '../controller/change-password';
import { authMiddleware } from '../../utils/auth-handler';
import { me } from '../controller/me';
import { logout } from '../controller/logout';

export const authRouter = express.Router();

const namespace = '/auth';

// Get all User
authRouter.post(`${namespace}/login`, login);
authRouter.post(`${namespace}/change-password`, authMiddleware, changePassword);
authRouter.get(`${namespace}/me`, authMiddleware, me);
authRouter.post(`${namespace}/logout`, authMiddleware, logout);