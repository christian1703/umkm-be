import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { Transaksi } from "../model/model";


export const getAllTransactions = async (req: Request, res: Response) => {
    try {
      logger.info("Fetching all users");
      const userRepository = AppDataSource.getRepository(Transaksi);
      const users = await userRepository.find({
        select: {
          id:true,
          type: true,
          channel: true,
          amount: true,
          file: true,
          transactionDate: true,
          isDeleted: true,
        },
        where: {
          isDeleted: false
        },
        order: {
          transactionDate: "DESC"
        }
      }
    );
      logger.info(`Found ${users.length} users`);
      res.json(users);
    } catch (error) {
      logger.error("Error fetching users:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };