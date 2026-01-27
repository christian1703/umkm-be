import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { User } from "../../user/model/model";
import { logger } from "../../utils/logger/logger";

export const me = async (req: Request, res: Response) => {
    try {
        const userId = req.user?.id;

        logger.info(req.user, "GET AUTH USER");

        // 1️⃣ Check auth
        if (!userId) {
            return res.status(401).json({
                message: "Unauthorized",
                success: false,
            });
        }

        // 2️⃣ Find user
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOne({
            where: { id: userId },
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found",
                success: false,
            });
        }

        // 3️⃣ Return auth user info (safe response)
        return res.status(200).json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                username: user.username,
                whatsapp: user.whatsapp,
                role: user.role,
                passwordChanged: user.passwordChanged,
                createdDate: user.createdDate,
                updatedDate: user.updatedDate,
            },
        });
    } catch (error) {
        logger.error(error, "Get auth user error");
        return res.status(500).json({
            message: "Internal server error",
            success: false,
        });
    }
};
