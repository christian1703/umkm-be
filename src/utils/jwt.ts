import jwt from "jsonwebtoken";
import { logger } from "./logger/logger";

const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";
const JWT_EXPIRES_IN: any = process.env?.JWT_EXPIRES_IN || "1h"

export interface JwtPayload {
    id: string;
    username: string;
    role: string;
}

export const signToken = (payload: JwtPayload): string => {
    return jwt.sign(payload, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
    });
};

export const verifyToken = (token: string): JwtPayload => {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
};
