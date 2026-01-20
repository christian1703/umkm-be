import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { Transaksi } from "../../transaksi/model/model";

export const getDashboard = async (req: Request, res: Response) => {
    try {
        const { 
            nilaiTimeFilter = 'daily', 
            frekuensiTimeFilter = 'daily' 
        } = req.query;

        const transaksiRepo = AppDataSource.getRepository(Transaksi);

        // Helper function untuk mendapatkan range tanggal
        const getDateRange = (filter: string) => {
            const now = new Date();
            // Set ke awal hari untuk start date
            const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
            // Set ke akhir hari untuk end date
            const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
            
            switch(filter) {
                case 'daily':
                    // 7 hari terakhir (termasuk hari ini)
                    const startDaily = new Date(startOfDay);
                    startDaily.setDate(startDaily.getDate() - 6);
                    return { start: startDaily, end: endOfDay };
                
                case 'weekly':
                    // 4 minggu terakhir (28 hari)
                    const startWeekly = new Date(startOfDay);
                    startWeekly.setDate(startWeekly.getDate() - 27);
                    return { start: startWeekly, end: endOfDay };
                
                case 'monthly':
                    // 6 bulan terakhir
                    const startMonthly = new Date(startOfDay);
                    startMonthly.setMonth(startMonthly.getMonth() - 5);
                    startMonthly.setDate(1);
                    return { start: startMonthly, end: endOfDay };
                
                default:
                    return { start: startOfDay, end: endOfDay };
            }
        };

        // Get date ranges
        const nilaiRange = getDateRange(nilaiTimeFilter as string);
        const frekuensiRange = getDateRange(frekuensiTimeFilter as string);

        // Query untuk nilai transaksi - Simplified
        const nilaiTransactions = await transaksiRepo
            .createQueryBuilder("t")
            .select("TO_CHAR(t.transaction_date, 'YYYY-MM-DD')", "date")
            .addSelect("SUM(CAST(t.amount AS DECIMAL))", "nilai")
            .where("t.is_deleted = :isDeleted", { isDeleted: false })
            .andWhere("t.transaction_date >= :start", { start: nilaiRange.start })
            .andWhere("t.transaction_date <= :end", { end: nilaiRange.end })
            .groupBy("TO_CHAR(t.transaction_date, 'YYYY-MM-DD')")
            .orderBy("TO_CHAR(t.transaction_date, 'YYYY-MM-DD')", "ASC")
            .getRawMany();

        // Query untuk frekuensi transaksi
        const frekuensiTransactions = await transaksiRepo
            .createQueryBuilder("t")
            .select("TO_CHAR(t.transaction_date, 'YYYY-MM-DD')", "date")
            .addSelect("COUNT(t.id)", "frekuensi")
            .where("t.is_deleted = :isDeleted", { isDeleted: false })
            .andWhere("t.transaction_date >= :start", { start: frekuensiRange.start })
            .andWhere("t.transaction_date <= :end", { end: frekuensiRange.end })
            .groupBy("TO_CHAR(t.transaction_date, 'YYYY-MM-DD')")
            .orderBy("TO_CHAR(t.transaction_date, 'YYYY-MM-DD')", "ASC")
            .getRawMany();

        // Query untuk pie chart - jenis transaksi
        const transactionTypes = await transaksiRepo
            .createQueryBuilder("t")
            .select("t.type", "name")
            .addSelect("COUNT(t.id)", "value")
            .where("t.is_deleted = :isDeleted", { isDeleted: false })
            .groupBy("t.type")
            .getRawMany();

        // Format data untuk nilai transaksi
        const formatNilaiData = (data: any[], filter: string) => {
            if (filter === 'daily') {
                const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
                const result = [];
                const today = new Date();
                
                for (let i = 6; i >= 0; i--) {
                    const date = new Date(today);
                    date.setDate(date.getDate() - i);
                    // Format date untuk matching
                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const day = String(date.getDate()).padStart(2, '0');
                    const dateStr = `${year}-${month}-${day}`;
                    const dayName = days[date.getDay()];
                    
                    const found = data.find(d => d.date === dateStr);
                    result.push({
                        day: dayName,
                        nilai: found ? parseFloat(found.nilai) : 0,
                        frekuensi: 0
                    });
                }
                return result;
            } else if (filter === 'weekly') {
                const result = [
                    { day: 'Minggu 1', nilai: 0, frekuensi: 0 },
                    { day: 'Minggu 2', nilai: 0, frekuensi: 0 },
                    { day: 'Minggu 3', nilai: 0, frekuensi: 0 },
                    { day: 'Minggu 4', nilai: 0, frekuensi: 0 }
                ];
                
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                data.forEach(d => {
                    const date = new Date(d.date + 'T00:00:00');
                    const daysDiff = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
                    const weekIndex = 3 - Math.floor(daysDiff / 7);
                    if (weekIndex >= 0 && weekIndex < 4) {
                        result[weekIndex].nilai += parseFloat(d.nilai);
                    }
                });
                
                return result;
            } else {
                // monthly
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
                const result = [];
                const today = new Date();
                
                for (let i = 5; i >= 0; i--) {
                    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
                    const monthName = months[date.getMonth()];
                    
                    const monthData = data.filter(d => {
                        const dDate = new Date(d.date + 'T00:00:00');
                        return dDate.getMonth() === date.getMonth() && 
                               dDate.getFullYear() === date.getFullYear();
                    });
                    
                    const totalNilai = monthData.reduce((sum, d) => sum + parseFloat(d.nilai), 0);
                    
                    result.push({
                        day: monthName,
                        nilai: totalNilai,
                        frekuensi: 0
                    });
                }
                return result;
            }
        };

        // Format data untuk frekuensi transaksi
        const formatFrekuensiData = (data: any[], filter: string) => {
            if (filter === 'daily') {
                const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
                const result = [];
                const today = new Date();
                
                for (let i = 6; i >= 0; i--) {
                    const date = new Date(today);
                    date.setDate(date.getDate() - i);
                    // Format date untuk matching
                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const day = String(date.getDate()).padStart(2, '0');
                    const dateStr = `${year}-${month}-${day}`;
                    const dayName = days[date.getDay()];
                    
                    const found = data.find(d => d.date === dateStr);
                    result.push({
                        day: dayName,
                        nilai: 0,
                        frekuensi: found ? parseInt(found.frekuensi) : 0
                    });
                }
                return result;
            } else if (filter === 'weekly') {
                const result = [
                    { day: 'Minggu 1', nilai: 0, frekuensi: 0 },
                    { day: 'Minggu 2', nilai: 0, frekuensi: 0 },
                    { day: 'Minggu 3', nilai: 0, frekuensi: 0 },
                    { day: 'Minggu 4', nilai: 0, frekuensi: 0 }
                ];
                
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                data.forEach(d => {
                    const date = new Date(d.date + 'T00:00:00');
                    const daysDiff = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
                    const weekIndex = 3 - Math.floor(daysDiff / 7);
                    if (weekIndex >= 0 && weekIndex < 4) {
                        result[weekIndex].frekuensi += parseInt(d.frekuensi);
                    }
                });
                
                return result;
            } else {
                // monthly
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
                const result = [];
                const today = new Date();
                
                for (let i = 5; i >= 0; i--) {
                    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
                    const monthName = months[date.getMonth()];
                    
                    const monthData = data.filter(d => {
                        const dDate = new Date(d.date + 'T00:00:00');
                        return dDate.getMonth() === date.getMonth() && 
                               dDate.getFullYear() === date.getFullYear();
                    });
                    
                    const totalFrekuensi = monthData.reduce((sum, d) => sum + parseInt(d.frekuensi), 0);
                    
                    result.push({
                        day: monthName,
                        nilai: 0,
                        frekuensi: totalFrekuensi
                    });
                }
                return result;
            }
        };

        const nilaiVolumeData = formatNilaiData(nilaiTransactions, nilaiTimeFilter as string);
        const frekuensiVolumeData = formatFrekuensiData(frekuensiTransactions, frekuensiTimeFilter as string);

        // Hitung total
        const totalNilai = nilaiVolumeData.reduce((sum, item) => sum + item.nilai, 0);
        const totalFrekuensi = frekuensiVolumeData.reduce((sum, item) => sum + item.frekuensi, 0);

        // Format pie chart data
        const totalTransactions = transactionTypes.reduce((sum, t) => sum + parseInt(t.value), 0);
        const pieChartData = transactionTypes.map((t, index) => {
            const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
            return {
                name: t.name,
                value: totalTransactions > 0 ? Math.round((parseInt(t.value) / totalTransactions) * 100) : 0,
                color: colors[index % colors.length]
            };
        });

        res.status(200).json({
            success: true,
            data: {
                totalNilai,
                totalFrekuensi,
                nilaiVolumeData,
                frekuensiVolumeData,
                transactionTypeData: pieChartData
            }
        });

    } catch (error) {
        logger.error("Error fetching dashboard data:", error);
        res.status(500).json({
            success: false,
            message: "Gagal mengambil data dashboard",
            error: error instanceof Error ? error.message : "Unknown error"
        });
    }
};