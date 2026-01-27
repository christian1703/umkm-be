import { Request, Response } from "express";
import { signToken } from "../../utils/jwt";
import { AppDataSource } from "../../postgres/data-source";
import { User } from "../../user/model/model";
import { comparePassword } from "../../utils/hash-password";
import { logger } from "../../utils/logger/logger";

export const login = async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body;

        // 1️⃣ Validate input
        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required",
            });
        }

        // 2️⃣ Find user
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOne({
            where: { username },
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid username or password",
            });
        }

        // 3️⃣ Check password
        const isPasswordValid = await comparePassword(
            password,
            user.passwordHash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid username or password",
            });
        }

        // 4️⃣ Generate JWT (with expiry inside signToken)
        const token = signToken({
            id: user.id,
            username: user.username,
            role: user.role,
        });

        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "strict",
            maxAge: 60 * 60 * 1000,
        });

        return res.status(200).json({
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                username: user.username,
                role: user.role,
                passwordChanged: user.passwordChanged,
            },
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};
