import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { DetailOrder, Transaksi } from "../model/model";
import { v4 as uuidv4 } from "uuid";
import multer from "multer";
import path from "path";
import fs from "fs/promises";

// Recommended: define the upload root once (better for maintenance)
const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");
const TRANSACTIONS_DIR = path.join(UPLOAD_ROOT, "transactions");

// ────────────────────────────────────────────────
// Multer configuration
// ────────────────────────────────────────────────
const storage = multer.diskStorage({
    destination: async (_req, _file, cb) => {
        try {
            // This is idempotent → safe to call multiple times
            await fs.mkdir(TRANSACTIONS_DIR, { recursive: true });
            cb(null, TRANSACTIONS_DIR);
        } catch (err) {
            logger.error("Failed to create upload directory", {
                dir: TRANSACTIONS_DIR,
                error: (err as Error).message,
            });
            cb(err as Error, "");
        }
    },

    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
        const safeName = `${uuidv4()}${ext}`;
        cb(null, safeName);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MiB
    fileFilter: (_req, file, cb) => {
        const allowed = ["image/jpeg", "image/jpg", "image/png"];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, JPEG, and PNG images are allowed"));
        }
    },
});

// ────────────────────────────────────────────────
// Controller (export as array → spread in router)
// ────────────────────────────────────────────────
export const createTransaction = [
    upload.single("file"),

    async (req: Request, res: Response) => {
        try {
            const { type, channel, amount, transactionDate, detail } = req.body;

            let fileUrl: string | null = null;

            if (req.file) {
                // Use relative path → good for serving via express.static("public")
                fileUrl = `/uploads/transactions/${req.file.filename}`;
            }

            if (!req.file)
                logger.warn("NO FILE UPLOADED")

            let detailItems: Partial<DetailOrder>[] = [];
            if (detail) {
                try {
                    detailItems = JSON.parse(detail);
                } catch (e) {
                    logger.warn("Invalid detail JSON", { error: (e as Error).message });
                    // decide: continue or return error?
                    // return res.status(400).json({ error: "Invalid detail format" });
                }
            }

            const trxRepo = AppDataSource.getRepository(Transaksi);

            const newTrx = trxRepo.create({
                id: uuidv4(),
                type: type as string,
                channel: channel as string,
                amount: Number(amount) || 0,
                transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
                createdBy: req.user?.username,
                updatedDate: new Date(),
                createdDate: new Date(),
                isDeleted: false,
                file: req.file?.filename ?? "",           // or null — depends on your entity
                detail: detailItems.map((item) => ({
                    ...item,
                    id: uuidv4(),
                })) as DetailOrder[],
            });

            const saved = await trxRepo.save(newTrx);

            return res.status(201).json(saved);
        } catch (error: any) {
            logger.error("Error creating transaction:", error);
            return res.status(500).json({
                error: "Internal server error",
                message: error.message || undefined,
            });
        }
    },
];