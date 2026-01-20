import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { v4 } from "uuid";
import bcrypt from "bcrypt";
import { User } from "../model/model";

export const deleteUser = async (req: Request, res: Response) => {
    try {
        const { id } = req.query;
        const UserRepo = AppDataSource.getRepository(User);

        const user = await UserRepo.findOne({
            where: { id: String(id) || "" }
        });

        if (!user) {
            return res.status(404).json({ error: "Kasir tidak ditemukan" });
        }

        await UserRepo.delete(user)

        res.json({
            message: "Kasir berhasil dihapus",
            data: { id }
        });

    } catch (error) {
        logger.error("Error deleting User:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};