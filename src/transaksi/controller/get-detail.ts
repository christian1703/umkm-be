import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { Transaksi } from "../model/model";
import { validate as isUUID } from "uuid";


export const getDetailTransaction = async (req: Request, res: Response) => {
    try {
        const { id } = req.body

        if (!isUUID(id)) {
            return res.status(400).json({
                message: "Invalid ID format",
            });
        }

        const trxRepo = AppDataSource.getRepository(Transaksi);

        const trx = await trxRepo.findOne({
            select: {
                id: true,
                type: true,
                channel: true,
                amount: true,
                file: true,
                transactionDate: true,
                isDeleted: true,
                createdBy: true,
                createdDate: true,
                detail: true
            },
            where: {
                id,
                isDeleted: false
            }
        });

        if (!trx) {
            return res.status(404).json({ message: "Transaksi not found" });
        }

        res.json(trx);
    } catch (error) {
        logger.error("Error fetching users:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};