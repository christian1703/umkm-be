import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { User } from "../model/model";

export const getAllUser = async (req: Request, res: Response) => {
    try {
        const {role}= req.query

        const cashierRepo = AppDataSource.getRepository(User);

        let whereCondition:any = {}

        if(role)
            whereCondition.role = String(role)

        const user = await cashierRepo.find({
            select: ["id", "name", "username", "whatsapp","role", "createdDate", "updatedDate"],
            where: whereCondition,
            order: { createdDate: "DESC" }
        });

        res.json({
            message: "Data kasir berhasil diambil",
            data: user,
            total: user?.length
        });

    } catch (error) {
        logger.error("Error fetching User:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};