import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { Transaksi } from "../model/model";
import { v4 } from "uuid";


export const createTransaction = async (req: Request, res: Response) => {
    try {
        const payload = req.body as Transaksi

        const id = v4().toString

        const trxRepo = AppDataSource.getRepository(Transaksi);

        const trx = trxRepo.create({
            type: payload.type,
            amount: payload.amount,
            channel: payload.channel,
            transactionDate: new Date,
            updatedDate: new Date,
            isDeleted: false,
            detail: payload.detail || {},
            file: payload.file
        })

        trx.detail.map(v=>v.id = v4())

        const savedTrx = await trxRepo.save(trx)

        res.json(savedTrx);
    } catch (error) {
        logger.error("Error fetching users:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};