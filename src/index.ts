import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import inventoryRoutes from './routes/inventory';
import machineRoutes from './routes/machines';
import productionRoutes from './routes/production';
import qcRoutes from './routes/qc';
import dashboardRoutes from './routes/dashboard';
import salesRoutes from './routes/sales';
import packingRoutes from './routes/packing';
import purchaseRoutes from './routes/purchase';
import vendorRoutes from './routes/vendors';

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// Log all requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

console.log('JWT_SECRET loaded:', process.env.JWT_SECRET ? 'Yes' : 'No');
if (process.env.JWT_SECRET) {
    console.log('JWT_SECRET starts with:', process.env.JWT_SECRET.substring(0, 3));
}

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/machines', machineRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/qc', qcRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/packing', packingRoutes);
app.use('/api/purchase', purchaseRoutes);
app.use('/api/vendors', vendorRoutes);

app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Admin Backend is running' });
});

app.listen(PORT, () => {
    console.log(`🚀 Admin Backend running on http://localhost:${PORT}`);
});
