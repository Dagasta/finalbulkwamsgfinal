import { Worker, Job, Queue } from 'bullmq';
import { waManager } from '../wa/manager.js';
import { parseSpintax, sanitizeJID, sleep } from '../utils/spintax.js';
import { Redis } from 'ioredis';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
});

export const messageQueue = new Queue('message-queue', { connection });

export const messageWorker = new Worker('message-queue', async (job: Job) => {
    const { userId, phoneNumber, message, mediaUrl, mediaType } = job.data;

    const sock = await waManager.getSession(userId);
    if (!sock) {
        throw new Error(`WhatsApp session not active for user ${userId}`);
    }

    const jid = sanitizeJID(phoneNumber);
    const finalMessage = parseSpintax(message);

    // Anti-ban: Simulate "Typing..."
    await sock.presenceSubscribe(jid);
    await sleep(1000);
    await sock.sendPresenceUpdate('composing', jid);

    // Random delay before sending (4-10 seconds as per requirements)
    const delay = Math.floor(Math.random() * (10000 - 4000 + 1)) + 4000;
    await sleep(delay);

    if (mediaUrl) {
        if (mediaType === 'VIDEO') {
            await sock.sendMessage(jid, { video: { url: mediaUrl }, caption: finalMessage });
        } else {
            await sock.sendMessage(jid, { image: { url: mediaUrl }, caption: finalMessage });
        }
    } else {
        await sock.sendMessage(jid, { text: finalMessage });
    }

    await sock.sendPresenceUpdate('paused', jid);

    return { status: 'SENT', jid, userId };
}, { connection });

messageWorker.on('completed', (job) => {
    console.log(`Job completed: ${job.id}`);
});

messageWorker.on('failed', (job, err) => {
    console.error(`Job failed: ${job?.id}`, err);
});
