import { PrismaClient } from '@prisma/client';
import type { AuthenticationCreds, AuthenticationState } from '@whiskeysockets/baileys';
import { initAuthCreds, BufferJSON } from '@whiskeysockets/baileys';

const prisma = new PrismaClient();

export const usePrismaAuthState = async (userId: string): Promise<{ state: AuthenticationState, saveCreds: () => Promise<void> }> => {

    const session = await prisma.session.findFirst({
        where: { userId }
    });

    let creds: AuthenticationCreds;
    let keys: any = {};

    if (session && session.authData) {
        const data = JSON.parse(session.authData, BufferJSON.reviver);
        creds = data.creds;
        keys = data.keys || {};
    } else {
        creds = initAuthCreds();
    }

    const saveCreds = async () => {
        const authData = JSON.stringify({ creds, keys }, BufferJSON.replacer);

        await prisma.session.upsert({
            where: { id: session?.id || 'new-' + userId },
            update: { authData, updatedAt: new Date() },
            create: {
                id: 'new-' + userId,
                userId,
                authData,
                status: 'CONNECTED'
            }
        });
    };

    return {
        state: {
            creds,
            keys: {
                get: (type, ids) => {
                    const data: any = {};
                    for (const id of ids) {
                        const value = keys[`${type}-${id}`];
                        if (value) data[id] = value;
                    }
                    return data;
                },
                set: (data) => {
                    for (const type in data) {
                        for (const id in (data as any)[type]) {
                            keys[`${type}-${id}`] = (data as any)[type][id];
                        }
                    }
                }
            }
        },
        saveCreds
    };
};
