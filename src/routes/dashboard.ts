import express from 'express';
import pool from '../config/db';
import { authenticateAdmin } from '../middleware/auth';

const router = express.Router();

router.get('/stats', authenticateAdmin, async (req, res) => {
    try {
        // 1. Users by role
        const usersByRole = await pool.query('SELECT role, COUNT(*) FROM users GROUP BY role');
        
        // 2. Machines status
        const machineStatus = await pool.query('SELECT status, COUNT(*) FROM machine_status GROUP BY status');
        const totalMachines = await pool.query('SELECT COUNT(*) FROM machine_status');

        // 3. Total production (Overall)
        const totalProduction = await pool.query(`
            SELECT SUM(total_output) as total 
            FROM production_logs
        `);

        // 4. Total QC (Overall)
        const totalQC = await pool.query(`
            SELECT COUNT(*) 
            FROM qc_logs
        `);

        // 5. Overall Attendance Summary (Most recent status per staff)
        const recentAttendance = await pool.query(`
            SELECT status, COUNT(*) 
            FROM (
                SELECT DISTINCT ON (staff_id) status 
                FROM attendance 
                ORDER BY staff_id, attendance_date DESC
            ) AS latest_attendance
            GROUP BY status
        `);

        // 6. Overall Head Attendance (Recent count)
        const headAttendance = await pool.query(`
            SELECT role, COUNT(*) 
            FROM head_attendance 
            GROUP BY role
        `);

        // 7. Sales summary (Overall)
        let salesSummary = null;
        try {
            const result = await pool.query(`
                SELECT 
                    COUNT(*) as count, 
                    COALESCE(SUM(total_amount), 0) as total,
                    COUNT(*) FILTER (WHERE approval_status = 'pending') as pending_count
                FROM sales_invoices
            `);
            salesSummary = result.rows[0];
        } catch (e) {
            // Table might not exist or be empty
        }

        // 8. Production Trend (Last 7 days)
        const productionTrend = await pool.query(`
            SELECT 
                TO_CHAR(created_at, 'DD Mon') as day,
                SUM(total_output) as output
            FROM production_logs
            WHERE created_at > CURRENT_DATE - INTERVAL '7 days'
            GROUP BY TO_CHAR(created_at, 'DD Mon'), created_at::date
            ORDER BY created_at::date ASC
        `);

        res.json({
            users: usersByRole.rows,
            machines: machineStatus.rows,
            totalMachines: totalMachines.rows[0].count,
            production: totalProduction.rows[0].total || 0,
            qc: totalQC.rows[0].count,
            attendance: recentAttendance.rows.length > 0 ? recentAttendance.rows : [{status: 'No Data', count: '0'}],
            headAttendance: headAttendance.rows,
            sales: salesSummary,
            productionTrend: productionTrend.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error fetching stats' });
    }
});

export default router;
