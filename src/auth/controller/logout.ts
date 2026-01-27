import { Request, Response } from "express";
import { logger } from "../../utils/logger/logger";

export const logout = async (req: Request, res: Response) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/", // penting supaya cookie benar-benar kehapus
        });

        logger.info(req.user, "LOGOUT");

        return res.status(200).json({
            message: "Logout successful",
        });
    } catch (error) {
        logger.error(error, "LOGOUT_ERROR");

        return res.status(500).json({
            message: "Internal server error",
        });
    }
};
