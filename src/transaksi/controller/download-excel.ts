import { Request, Response } from "express";
import ExcelJS from "exceljs";
import { AppDataSource } from "../../postgres/data-source";
import { Transaksi } from "../model/model";

export const downloadTransaksiExcel = async (
    req: Request,
    res: Response
) => {
    try {
        const repo = AppDataSource.getRepository(Transaksi);

        const data = await repo.find({
            where: { isDeleted: false },
            order: { transactionDate: "DESC" },
        });

        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("Data Transaksi");

        sheet.columns = [
            { header: "No", key: "no", width: 5 },
            { header: "Tanggal Transaksi", key: "transactionDate", width: 20 },
            { header: "Jenis Transaksi", key: "type", width: 20 },
            { header: "Channel", key: "channel", width: 20 },
            { header: "Nominal", key: "amount", width: 18 },
            { header: "Detail Transaksi", key: "detailTransaksi", width: 18 },
        ];

        data.forEach((trx, index) => {
            sheet.addRow({
                no: index + 1,
                transactionDate: trx.transactionDate,
                type: trx.type,
                channel: trx.channel,
                amount: Number(trx.amount),
                detailTransaksi: trx.detail,
            });
        });

        // Format header
        sheet.getRow(1).font = { bold: true };

        const now = new Date()

        const yy = String(now.getFullYear()).slice(-2)
        const dd = String(now.getDate()).padStart(2, '0')
        const hh = String(now.getHours()).padStart(2, '0')
        const min = String(now.getMinutes()).padStart(2, '0')

        const months = [
            'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
            'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'
        ]

        const monthWord = months[now.getMonth()]

        const filename = `TRANSAKSI_${yy}${monthWord}${dd}_${hh}-${min}.xlsx`

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${filename}"`
        );

        // INI PENTING
        res.setHeader(
            "Access-Control-Expose-Headers",
            "Content-Disposition"
        );

        await workbook.xlsx.write(res);
        res.end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Gagal download Excel" });
    }
};
