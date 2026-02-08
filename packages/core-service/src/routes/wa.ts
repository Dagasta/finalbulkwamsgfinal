import { Router } from 'express';
import { waManager } from '../wa/manager.js';

const router = Router();

router.get('/connect', async (req: any, res) => {
    const userId = req.user.id;
    try {
        await waManager.initSession(userId);
        res.json({ message: 'Initializing session...' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to initialize session' });
    }
});

router.get('/status', async (req: any, res) => {
    const userId = req.user.id;
    const sock = await waManager.getSession(userId);
    const qr = waManager.getQR(userId);

    if (sock) {
        res.json({ status: 'CONNECTED' });
    } else if (qr) {
        res.json({ status: 'QR_READY', qr });
    } else {
        res.json({ status: 'DISCONNECTED' });
    }
});

router.post('/logout', async (req: any, res) => {
    const userId = req.user.id;
    try {
        await waManager.logout(userId);
        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to logout' });
    }
});

export default router;
