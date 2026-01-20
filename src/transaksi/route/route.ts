import express from 'express';
import { getAllTransactions } from '../controller/get-all';
import { createTransaction } from '../controller/create';
import { getDetailTransaction } from '../controller/get-detail';

export const transaksiRouter = express.Router();
const namespace = '/transaksi'

transaksiRouter.post(`${namespace}/get-all`, getAllTransactions)
transaksiRouter.post(`${namespace}/get-detail`, getDetailTransaction)
transaksiRouter.post(`${namespace}/create`, createTransaction)