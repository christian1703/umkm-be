import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { v4 } from "uuid";
import bcrypt from "bcrypt";
import { User } from "../model/model";

// CREATE - Tambah kasir baru
export const createUser = async (req: Request, res: Response) => {
    try {
        const { name, username, whatsappNumber, role } = req.body;

        // Validasi input
        if (!name || !username || !whatsappNumber) {
            return res.status(400).json({
                error: "Semua field harus diisi (name, username, password, nomorWa)"
            });
        }

        const UserRepo = AppDataSource.getRepository(User);

        // Cek apakah username sudah ada
        const existingUser = await UserRepo.findOne({
            where: { username }
        });

        if (existingUser) {
            return res.status(409).json({
                error: "Username sudah digunakan"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash("pass1234", 10);

        // Create User baru
        const user = UserRepo.create({
            id: v4(),
            name,
            username,
            passwordHash: hashedPassword,
            createdDate: new Date,
            updatedDate: new Date,
            passwordChanged: false,
            role: role,
            whatsapp: whatsappNumber,
        });

        const savedUser = await UserRepo.save(user);

        // Hapus password dari response
        const { passwordHash: _, ...UserData } = savedUser;

        res.status(201).json({
            message: "Kasir berhasil ditambahkan",
            data: UserData
        });

    } catch (error) {
        logger.error("Error creating User:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
