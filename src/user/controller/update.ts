import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { v4 } from "uuid";
import bcrypt from "bcrypt";
import { User } from "../model/model";

export const updateUser = async (req: Request, res: Response) => {
    try {
        const { name, whatsapp, password, id } = req.body;

        // Validasi input
        if (!name || !whatsapp || !id) {
            return res.status(400).json({
                error: "Semua field harus diisi (id, nama, password, whatsapp)"
            });
        }

        const UserRepo = AppDataSource.getRepository(User);

        // Cek apakah username sudah ada
        const existingUser = await UserRepo.findOne({
            where: { id }
        });

        if (!existingUser) {
            return res.status(404).json({
                error: "Username tidak ada"
            });
        }

        let payload: any = {
            name,
            updatedDate: new Date(),
            whatsapp: whatsapp,
        }

        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);
            payload.passwordHash = hashedPassword
        }

        await UserRepo.update(
            { id: existingUser.id },
            { ...payload },
        );

        const { passwordHash, ...safeUser } = existingUser;

        res.status(201).json({
            message: "User berhasil diubah",
            data: safeUser
        });

    } catch (error) {
        logger.error("Error updating User:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
