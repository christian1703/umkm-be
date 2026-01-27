import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { v4 } from "uuid";
import bcrypt from "bcrypt";
import { User } from "../model/model";
import { isUUID } from "validator";

export const deleteUser = async (req: Request, res: Response) => {
    try {
        let { id } = req.query;


        if (!id)
            return res.status(400).json({ error: "ID Required" });

        id = String(id)

        if (!isUUID(id))
            return res.status(400).json({ error: "ID Must UUID" });

        const UserRepo = AppDataSource.getRepository(User);

        const user = await UserRepo.findOne({
            where: { id: id || "" }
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