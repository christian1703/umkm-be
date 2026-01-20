import express from 'express';
import { createUser } from '../controller/create';
import { getAllUser } from '../controller/get-all';
import { getUserById } from '../controller/get-detail';
import { deleteUser } from '../controller/delete';

export const userRouter = express.Router();

const namespace = '/user';

// Get all User
userRouter.get(`${namespace}/get-all`, getAllUser);

// Get User detail by ID
userRouter.get(`${namespace}/get-detail/:id`, getUserById);

// Create new User
userRouter.post(`${namespace}/create`, createUser);

// Delete User (soft delete)
userRouter.delete(`${namespace}/delete`, deleteUser);