import type {
    ConnectionState,
    WASocket
} from '@whiskeysockets/baileys';
import makeWASocket, {
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import EventEmitter from 'events';
import pino from 'pino';
import { usePrismaAuthState } from './prisma-auth.js';

const logger = pino({ level: 'silent' });

class WhatsAppManager extends EventEmitter {
    private sessions: Map<string, WASocket> = new Map();
    private qrData: Map<string, string> = new Map();

    async getSession(userId: string): Promise<WASocket | undefined> {
        return this.sessions.get(userId);
    }

    async initSession(userId: string) {
        if (this.sessions.has(userId)) return;

        const { state, saveCreds } = await usePrismaAuthState(userId);
        const { version } = await fetchLatestBaileysVersion();

        const sock = makeWASocket({
            version,
            printQRInTerminal: false,
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, logger),
            },
            logger,
            browser: ['BulkWaMsg Enterprise', 'Chrome', '1.0.0'],
        });

        sock.ev.on('creds.update', saveCreds);

        sock.ev.on('connection.update', (update: Partial<ConnectionState>) => {
            const { connection, lastDisconnect, qr } = update;

            if (qr) {
                this.qrData.set(userId, qr);
            }

            if (connection === 'close') {
                const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
                console.log(`Connection closed for ${userId}. Reconnecting: ${shouldReconnect}`);

                this.sessions.delete(userId);
                this.qrData.delete(userId);

                if (shouldReconnect) {
                    this.initSession(userId);
                }
            } else if (connection === 'open') {
                console.log(`Connection opened for ${userId}`);
                this.sessions.set(userId, sock);
                this.qrData.delete(userId);
                this.emit('connected', userId);
            }
        });

        return sock;
    }

    getQR(userId: string): string | undefined {
        return this.qrData.get(userId);
    }

    async logout(userId: string) {
        const sock = this.sessions.get(userId);
        if (sock) {
            await sock.logout();
            this.sessions.delete(userId);
        }
    }
}

export const waManager = new WhatsAppManager();
