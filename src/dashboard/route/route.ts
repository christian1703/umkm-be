import express from 'express';
import { getDashboard } from '../controller/get-all';

export const dashboardRouter = express.Router();

const namespace = '/dashboard';

dashboardRouter.get(`${namespace}/get-all`, getDashboard);