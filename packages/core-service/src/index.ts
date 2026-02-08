import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import waRoutes from './routes/wa.js';
import paymentRoutes from './routes/payment.js';
import { authMiddleware } from './utils/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Main Routes (Protected)
app.use('/api/wa', authMiddleware, waRoutes);
app.use('/api/payment', authMiddleware, paymentRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 BulkWaMsg Core Service running on port ${PORT}`);
});
