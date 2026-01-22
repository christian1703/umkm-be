import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { Transaksi } from "../model/model";

export const deleteTransaction = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const trxRepo = AppDataSource.getRepository(Transaksi);

        const trx = await trxRepo.findOne({
            where: { id, isDeleted: false }
        });

        if (!trx) {
            return res.status(404).json({ message: "Transaction not found" });
        }

        trx.isDeleted = true;
        trx.updatedDate = new Date();

        const deletedTrx = await trxRepo.save(trx);

        res.json({
            message: "Transaction deleted successfully",
            data: deletedTrx
        });
    } catch (error) {
        logger.error("Error deleting transaction:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
