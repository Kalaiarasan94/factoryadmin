import pkg from 'pg';
const { Pool } = pkg;
import bcrypt from 'bcryptjs';

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'postgres',
    password: 'Post@123',
    port: 5432,
});

async function setup() {
    const client = await pool.connect();
    try {
        console.log('--- Starting DB Setup ---');

        // 1. Hash admin password
        const hashedPassword = await bcrypt.hash('admin123', 10);

        // 2. Insert admin user if not exists
        const userCheck = await client.query("SELECT * FROM users WHERE username = 'admin'");
        if (userCheck.rows.length === 0) {
            await client.query(
                "INSERT INTO users (username, password, role) VALUES ($1, $2, $3)",
                ['admin', hashedPassword, 'ADMIN']
            );
            console.log('✅ Admin user created.');
        } else {
            // Update password just in case it was not hashed
            await client.query(
                "UPDATE users SET password = $1, role = 'ADMIN' WHERE username = 'admin'",
                [hashedPassword]
            );
            console.log('✅ Admin user updated with hashed password.');
        }

        // 3. Create qc_logs table
        await client.query(`
            CREATE TABLE IF NOT EXISTS qc_logs (
                id SERIAL PRIMARY KEY,
                machine_id INTEGER,
                last_hour_production INTEGER,
                average_weight NUMERIC(10,3),
                rejection_pcs INTEGER DEFAULT 0,
                remarks TEXT,
                timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                qa_staff TEXT
            )
        `);
        console.log('✅ Table qc_logs checked/created.');

        // 4. Ensure sales tables exist
        await client.query(`
            CREATE TABLE IF NOT EXISTS sales_customers (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT
            )
        `);
        await client.query(`
            CREATE TABLE IF NOT EXISTS sales_invoices (
                id SERIAL PRIMARY KEY,
                customer_id INTEGER,
                customer_name TEXT,
                category TEXT,
                total_amount NUMERIC(15,2),
                invoice_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);
        await client.query(`
            CREATE TABLE IF NOT EXISTS sales_invoice_items (
                id SERIAL PRIMARY KEY,
                invoice_id INTEGER REFERENCES sales_invoices(id) ON DELETE CASCADE,
                product_id INTEGER,
                product_name TEXT,
                quantity INTEGER,
                price_per_unit NUMERIC(15,2),
                line_total NUMERIC(15,2)
            )
        `);
        console.log('✅ Sales tables checked/created.');

        console.log('--- DB Setup Completed ---');
    } catch (err) {
        console.error('❌ Error during setup:', err);
    } finally {
        client.release();
        await pool.end();
    }
}

setup();
