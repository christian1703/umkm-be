import { Request, Response } from "express";
import { AppDataSource } from "../../postgres/data-source";
import { logger } from "../../utils/logger/logger";
import { Transaksi } from "../../transaksi/model/model";

export const getDashboard = async (req: Request, res: Response) => {
    try {
        const {
            timeFilter = 'today',
            startDate,
            endDate
        } = req.query;

        if (timeFilter === 'custom' && (!startDate || !endDate)) {
            return res.status(400).json({
                success: false,
                message: "Start date and end date are required for custom filter"
            });
        }

        const transaksiRepo = AppDataSource.getRepository(Transaksi);

        // Helper function untuk mendapatkan range tanggal
        const getDateRange = (filter: string) => {
            const now = new Date();
            const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
            const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

            switch (filter) {
                case 'today':
                    return { start: startOfDay, end: endOfDay };

                case 'daily':
                    const startDaily = new Date(startOfDay);
                    startDaily.setDate(startDaily.getDate() - 6);
                    return { start: startDaily, end: endOfDay };

                case 'weekly':
                    const startWeekly = new Date(startOfDay);
                    startWeekly.setDate(startWeekly.getDate() - 27);
                    return { start: startWeekly, end: endOfDay };

                case 'monthly':
                    const startMonthly = new Date(startOfDay);
                    startMonthly.setMonth(startMonthly.getMonth() - 5);
                    startMonthly.setDate(1);
                    return { start: startMonthly, end: endOfDay };

                case 'yearly':
                    const startYearly = new Date(startOfDay);
                    startYearly.setMonth(startYearly.getMonth() - 11);
                    startYearly.setDate(1);
                    return { start: startYearly, end: endOfDay };

                default:
                    return { start: startOfDay, end: endOfDay };
            }
        };

        // Helper function untuk mendapatkan range periode sebelumnya
        const getPreviousDateRange = (filter: string, currentRangeInput?: { start: Date, end: Date }) => {
            const currentRange = currentRangeInput || getDateRange(filter);
            const duration = currentRange.end.getTime() - currentRange.start.getTime();

            return {
                start: new Date(currentRange.start.getTime() - duration),
                end: new Date(currentRange.start.getTime() - 1)
            };
        };

        const currentRange = timeFilter === 'custom'
            ? { start: new Date(startDate as string), end: new Date(endDate as string) }
            : getDateRange(timeFilter as string);
        const previousRange = getPreviousDateRange(timeFilter as string, currentRange);

        // Query untuk current period - daily breakdown by type
        const currentTransactions = await transaksiRepo
            .createQueryBuilder("t")
            .select("TO_CHAR(t.transaction_date, 'YYYY-MM-DD')", "date")
            .addSelect("t.type", "type")
            .addSelect("SUM(CAST(t.amount AS DECIMAL))", "nilai")
            .addSelect("COUNT(t.id)", "frekuensi")
            .where("t.is_deleted = :isDeleted", { isDeleted: false })
            .andWhere("t.transaction_date >= :start", { start: currentRange.start })
            .andWhere("t.transaction_date <= :end", { end: currentRange.end })
            .groupBy("TO_CHAR(t.transaction_date, 'YYYY-MM-DD')")
            .addGroupBy("t.type")
            .orderBy("TO_CHAR(t.transaction_date, 'YYYY-MM-DD')", "ASC")
            .getRawMany();

        // Query untuk previous period (growth comparison)
        const previousPeriodStats = await transaksiRepo
            .createQueryBuilder("t")
            .select("SUM(CASE WHEN t.type = 'PEMASUKAN' THEN CAST(t.amount AS DECIMAL) ELSE 0 END)", "total_pemasukan")
            .addSelect("SUM(CASE WHEN t.type = 'PENGELUARAN' THEN CAST(t.amount AS DECIMAL) ELSE 0 END)", "total_pengeluaran")
            .addSelect("COUNT(t.id)", "total_frekuensi")
            .where("t.is_deleted = :isDeleted", { isDeleted: false })
            .andWhere("t.transaction_date >= :start", { start: previousRange.start })
            .andWhere("t.transaction_date <= :end", { end: previousRange.end })
            .getRawOne();

        // Query untuk pie chart - distribution by transaction type
        const transactionTypes = await transaksiRepo
            .createQueryBuilder("t")
            .select("t.type", "name")
            .addSelect("SUM(CAST(t.amount AS DECIMAL))", "value")  // Changed from COUNT to SUM
            .where("t.is_deleted = :isDeleted", { isDeleted: false })
            .andWhere("t.transaction_date >= :start", { start: currentRange.start })
            .andWhere("t.transaction_date <= :end", { end: currentRange.end })
            .groupBy("t.type")
            .getRawMany();

        // Query untuk top 5 channels by total transaction count, with split by type
        const topChannelsRaw = await transaksiRepo
            .createQueryBuilder("t")
            .select("t.channel", "channel")
            .addSelect("COUNT(t.id)", "total_count")
            .addSelect(
                "SUM(CASE WHEN t.type = 'PEMASUKAN' THEN CAST(t.amount AS DECIMAL) ELSE 0 END)",
                "pemasukan_amount"
            )
            .addSelect(
                "SUM(CASE WHEN t.type = 'PENGELUARAN' THEN CAST(t.amount AS DECIMAL) ELSE 0 END)",
                "pengeluaran_amount"
            )
            .addSelect(
                "COUNT(CASE WHEN t.type = 'PEMASUKAN' THEN 1 END)",
                "pemasukan_count"
            )
            .addSelect(
                "COUNT(CASE WHEN t.type = 'PENGELUARAN' THEN 1 END)",
                "pengeluaran_count"
            )
            .where("t.is_deleted = :isDeleted", { isDeleted: false })
            .andWhere("t.transaction_date >= :start", { start: currentRange.start })
            .andWhere("t.transaction_date <= :end", { end: currentRange.end })
            .groupBy("t.channel")
            .orderBy("total_count", "DESC")
            .limit(5)
            .getRawMany();

        // Format combined volume data (income + expense per period unit)
        const formatCombinedData = (data: any[], filter: string, range: { start: Date, end: Date }) => {
            const pemasukan = data.filter(d => d.type === 'PEMASUKAN');
            const pengeluaran = data.filter(d => d.type === 'PENGELUARAN');
            const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];

            if (filter === 'today') {
                const today = new Date();
                const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                const foundPem = pemasukan.find(d => d.date === dateStr);
                const foundPen = pengeluaran.find(d => d.date === dateStr);

                return [{
                    day: 'Hari Ini',
                    nilaiPemasukan: foundPem ? parseFloat(foundPem.nilai) : 0,
                    nilaiPengeluaran: foundPen ? parseFloat(foundPen.nilai) : 0,
                    frekuensiPemasukan: foundPem ? parseInt(foundPem.frekuensi) : 0,
                    frekuensiPengeluaran: foundPen ? parseInt(foundPen.frekuensi) : 0
                }];
            }

            if (filter === 'custom') {
                const result = [];
                let current = new Date(range.start);
                current.setHours(0, 0, 0, 0);
                const end = new Date(range.end);
                end.setHours(23, 59, 59, 999);

                while (current <= end) {
                    const dateStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
                    const dayName = days[current.getDay()] + ' ' + current.getDate();

                    const foundPem = pemasukan.find(d => d.date === dateStr);
                    const foundPen = pengeluaran.find(d => d.date === dateStr);

                    result.push({
                        day: dayName,
                        nilaiPemasukan: foundPem ? parseFloat(foundPem.nilai) : 0,
                        nilaiPengeluaran: foundPen ? parseFloat(foundPen.nilai) : 0,
                        frekuensiPemasukan: foundPem ? parseInt(foundPem.frekuensi) : 0,
                        frekuensiPengeluaran: foundPen ? parseInt(foundPen.frekuensi) : 0
                    });
                    current.setDate(current.getDate() + 1);
                }
                return result;
            }

            if (filter === 'daily') {
                const result = [];
                const today = new Date();

                for (let i = 6; i >= 0; i--) {
                    const date = new Date(today);
                    date.setDate(date.getDate() - i);
                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const day = String(date.getDate()).padStart(2, '0');
                    const dateStr = `${year}-${month}-${day}`;
                    const dayName = days[date.getDay()];

                    const foundPem = pemasukan.find(d => d.date === dateStr);
                    const foundPen = pengeluaran.find(d => d.date === dateStr);

                    result.push({
                        day: dayName,
                        nilaiPemasukan: foundPem ? parseFloat(foundPem.nilai) : 0,
                        nilaiPengeluaran: foundPen ? parseFloat(foundPen.nilai) : 0,
                        frekuensiPemasukan: foundPem ? parseInt(foundPem.frekuensi) : 0,
                        frekuensiPengeluaran: foundPen ? parseInt(foundPen.frekuensi) : 0
                    });
                }
                return result;
            } else if (filter === 'weekly') {
                const result = [
                    { day: 'Minggu 1', nilaiPemasukan: 0, nilaiPengeluaran: 0, frekuensiPemasukan: 0, frekuensiPengeluaran: 0 },
                    { day: 'Minggu 2', nilaiPemasukan: 0, nilaiPengeluaran: 0, frekuensiPemasukan: 0, frekuensiPengeluaran: 0 },
                    { day: 'Minggu 3', nilaiPemasukan: 0, nilaiPengeluaran: 0, frekuensiPemasukan: 0, frekuensiPengeluaran: 0 },
                    { day: 'Minggu 4', nilaiPemasukan: 0, nilaiPengeluaran: 0, frekuensiPemasukan: 0, frekuensiPengeluaran: 0 }
                ];

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                [...pemasukan, ...pengeluaran].forEach(d => {
                    const date = new Date(d.date + 'T00:00:00');
                    const daysDiff = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
                    const weekIndex = 3 - Math.floor(daysDiff / 7);
                    if (weekIndex >= 0 && weekIndex < 4) {
                        if (d.type === 'PEMASUKAN') {
                            result[weekIndex].nilaiPemasukan += parseFloat(d.nilai);
                            result[weekIndex].frekuensiPemasukan += parseInt(d.frekuensi);
                        } else {
                            result[weekIndex].nilaiPengeluaran += parseFloat(d.nilai);
                            result[weekIndex].frekuensiPengeluaran += parseInt(d.frekuensi);
                        }
                    }
                });

                return result;
            } else if (filter === 'monthly' || filter === 'yearly') {
                const numMonths = filter === 'monthly' ? 5 : 11;
                const result = [];
                const today = new Date();

                for (let i = numMonths; i >= 0; i--) {
                    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
                    const monthName = months[date.getMonth()];
                    const yearSuffix = filter === 'yearly' ? ` '${date.getFullYear() % 100}` : '';

                    const monthPem = pemasukan.filter(d => {
                        const dDate = new Date(d.date + 'T00:00:00');
                        return dDate.getMonth() === date.getMonth() && dDate.getFullYear() === date.getFullYear();
                    });
                    const monthPen = pengeluaran.filter(d => {
                        const dDate = new Date(d.date + 'T00:00:00');
                        return dDate.getMonth() === date.getMonth() && dDate.getFullYear() === date.getFullYear();
                    });

                    const totalNilaiPem = monthPem.reduce((sum, d) => sum + parseFloat(d.nilai), 0);
                    const totalFrekuensiPem = monthPem.reduce((sum, d) => sum + parseInt(d.frekuensi), 0);
                    const totalNilaiPen = monthPen.reduce((sum, d) => sum + parseFloat(d.nilai), 0);
                    const totalFrekuensiPen = monthPen.reduce((sum, d) => sum + parseInt(d.frekuensi), 0);

                    result.push({
                        day: monthName + yearSuffix,
                        nilaiPemasukan: totalNilaiPem,
                        nilaiPengeluaran: totalNilaiPen,
                        frekuensiPemasukan: totalFrekuensiPem,
                        frekuensiPengeluaran: totalFrekuensiPen
                    });
                }
                return result;
            }
            return [];
        };

        const combinedVolumeData = formatCombinedData(currentTransactions, timeFilter as string, currentRange);

        // Calculate totals for current period
        const totalPemasukan = combinedVolumeData.reduce((sum, item) => sum + item.nilaiPemasukan, 0);
        const totalPengeluaran = combinedVolumeData.reduce((sum, item) => sum + item.nilaiPengeluaran, 0);
        const totalNilai = totalPemasukan - totalPengeluaran;
        const totalFrekuensi = combinedVolumeData.reduce((sum, item) => sum + (item.frekuensiPemasukan + item.frekuensiPengeluaran), 0);

        // Previous period stats
        const previousPemasukan = previousPeriodStats?.total_pemasukan ? parseFloat(previousPeriodStats.total_pemasukan) : 0;
        const previousPengeluaran = previousPeriodStats?.total_pengeluaran ? parseFloat(previousPeriodStats.total_pengeluaran) : 0;
        const previousPeriodNilai = previousPemasukan - previousPengeluaran;
        const previousPeriodFrekuensi = previousPeriodStats?.total_frekuensi ? parseInt(previousPeriodStats.total_frekuensi) : 0;

        // Average transaction value (gross - includes both income & expense)
        const averageTransactionValue = totalFrekuensi > 0 ? (totalPemasukan + totalPengeluaran) / totalFrekuensi : 0;

        // Peak day based on total frequency
        const peakDayData = combinedVolumeData.reduce((max, item) => {
            const totalFrek = item.frekuensiPemasukan + item.frekuensiPengeluaran;
            return totalFrek > (max.frekuensiPemasukan + max.frekuensiPengeluaran) ? item : max;
        }, combinedVolumeData[0] || { frekuensiPemasukan: 0, frekuensiPengeluaran: 0 });
        const peakDay = peakDayData.day || '-';

        // Format pie chart data (percentage)
        const totalAmount = transactionTypes.reduce((sum, t) => sum + parseFloat(t.value || '0'), 0);
        const pieChartData = transactionTypes.map((t, index) => {
            const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
            const amount = parseFloat(t.value || '0');
            const percentage = totalAmount > 0 ? Math.round((amount / totalAmount) * 100) : 0;
            return {
                name: t.name || 'Unknown',
                value: percentage,
                amount: amount,  // Include actual amount for reference
                color: colors[index % colors.length]
            };
        });

        // Format top channels
        const formattedTopChannels = topChannelsRaw.map(c => {
            const safeNum = (val: any) => Number(val) || 0;
            return {
                channel: c.channel || "Unknown",
                count: safeNum(c.total_count),
                pemasukanCount: safeNum(c.pemasukan_count),
                pengeluaranCount: safeNum(c.pengeluaran_count),
                pemasukanAmount: safeNum(c.pemasukan_amount),
                pengeluaranAmount: safeNum(c.pengeluaran_amount),
                totalAmount: safeNum(c.pemasukan_amount) + safeNum(c.pengeluaran_amount),
            };
        });

        res.status(200).json({
            success: true,
            data: {
                totalNilai,
                totalFrekuensi,
                previousPeriodNilai,
                previousPeriodFrekuensi,
                averageTransactionValue,
                peakDay,
                combinedVolumeData,
                transactionTypeData: pieChartData,
                topChannels: formattedTopChannels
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