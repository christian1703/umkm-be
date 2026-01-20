import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { v4 } from "uuid";
import bcrypt from "bcrypt";
import { User } from "../model/model";

export const getUserById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const UserRepo = AppDataSource.getRepository(User);

        const user = await UserRepo.findOne({
            where: { id },
            select: ["id", "name", "username", "role", "whatsapp", "createdDate", "updatedDate"]
        });

        if (!user) {
            return res.status(404).json({ error: "Kasir tidak ditemukan" });
        }

        res.json({
            message: "Data kasir berhasil diambil",
            data: user
        });

    } catch (error) {
        logger.error("Error fetching User:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};