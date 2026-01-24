import { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";

export const imageHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { filename } = req.params;

  const imagePath = path.join(
    __dirname,
    "../../public/uploads/transactions",
    filename
  );

  if (!fs.existsSync(imagePath)) {
    return res.status(404).json({
      error: "Resource not found",
      resource: "image",
      filename,
    });
  }

  res.sendFile(imagePath);
};
