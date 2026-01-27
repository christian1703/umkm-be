import jwt from "jsonwebtoken";
import { logger } from "./logger/logger";

export const authMiddleware = (req: any, res: any, next: any) => {
    try {
        const token =
            req.cookies?.token ||
            req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        logger.info(token, "TOKEN")

        const decoded = jwt.verify(token, process.env.JWT_SECRET!);
        req.user = decoded;
        logger.info(req.user, "USER LOGIN")
        next();
    } catch (err: any) {
        logger.error(err)
        if (err.name === "TokenExpiredError") {
            return res.status(401).json({
                message: "Token expired",
            });
        }

        return res.status(401).json({
            message: "Invalid token",
        });
    }
};
