import { Router } from 'express';
import dotenv from 'dotenv';

dotenv.config();

const router = Router();
const ZIINA_API_URL = 'https://api-v2.ziina.com/api/payment_intent';
const ZIINA_API_KEY = process.env.ZIINA_API_KEY;

router.post('/create-intent', async (req, res) => {
    const { amount, currency = 'AED', success_url, cancel_url } = req.body;

    if (!amount) {
        return res.status(400).json({ error: 'Amount is required' });
    }

    try {
        const response = await fetch(ZIINA_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${ZIINA_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: Math.round(amount * 100), // Convert to fils
                currency,
                success_url: success_url || `${process.env.FRONTEND_URL}/payment/success`,
                cancel_url: cancel_url || `${process.env.FRONTEND_URL}/payment/cancel`,
                test: process.env.NODE_ENV !== 'production'
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to create Ziina payment intent');
        }

        res.json({
            redirect_url: data.redirect_url,
            intent_id: data.id
        });
    } catch (error: any) {
        console.error('Ziina Error:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
