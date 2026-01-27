import { Express, Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { User } from "../../user/model/model";
import { comparePassword, hashPassword } from "../../utils/hash-password";
import { logger } from "../../utils/logger/logger";

export const changePassword = async (req: Request, res: Response) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user?.id; 

        logger.info(req.user, "LOGIN")

        // 1️⃣ Validate input
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Current password and ew password are required",
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: "New password must be different from current password",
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
            });
        }

        // 3️⃣ Check current password
        const isPasswordValid = await comparePassword(
            currentPassword,
            user.passwordHash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Current password is incorrect",
            });
        }

        // 4️⃣ Hash new password
        const newPasswordHash = await hashPassword(newPassword);

        // 5️⃣ Update password
        user.passwordHash = newPasswordHash;
        user.passwordChanged = true;

        await userRepository.save(user);

        logger.info(`Password changed for user ${user.username}`);

        return res.status(200).json({
            message: "Password changed successfully",
            success: true
        });
    } catch (error) {
        console.error("Change password error:", error);
        return res.status(500).json({
            message: "Internal server error",
            success: false
        });
    }
};
