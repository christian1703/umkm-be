import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { v4 } from "uuid";
import bcrypt from "bcrypt";
import { User } from "../model/model";

export const updateUser = async (req: Request, res: Response) => {
    try {
        const { name, username, whatsappNumber, password } = req.body;

        // Validasi input
        if (!name || !username || !whatsappNumber || !password) {
            return res.status(400).json({
                error: "Semua field harus diisi (name, username, password, nomorWa)"
            });
        }

        const UserRepo = AppDataSource.getRepository(User);

        // Cek apakah username sudah ada
        const existingUser = await UserRepo.findOne({
            where: { username }
        });

        if (!existingUser) {
            return res.status(404).json({
                error: "Username tidak ada"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create User baru
        await UserRepo.update(
            { id: existingUser.id },
            {
                name,
                username,
                passwordHash: hashedPassword,
                updatedDate: new Date,
                passwordChanged: true,
                whatsapp: whatsappNumber,
            }
        );

        const { passwordHash, ...safeUser } = existingUser;


        res.status(201).json({
            message: "Kasir berhasil ditambahkan",
            data: safeUser
        });

    } catch (error) {
        logger.error("Error creating User:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
