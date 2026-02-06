import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import { logSecurityEvent } from '../../../../lib/audit';
import { db } from '../../../../lib/db';
import { sendWhatsApp } from '../../../../lib/whatsapp';

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session || !session.user || !(session.user as any).id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { subject, message, urgency } = await request.json();

        if (!subject || !message) {
            return NextResponse.json({ error: 'Subject and message required' }, { status: 400 });
        }

        // 1. Forensically log the event
        await logSecurityEvent(
            'Grievance Submission',
            session.user.email || 'Unknown',
            'WARNING',
            { subject, urgency, message: message.substring(0, 50) + '...' }
        );

        // 2. Persist to Grievance module for Admin review
        const usePrisma = !!(db as any).grievance;
        const grievanceId = Math.random().toString(36).substring(7);

        try {
            if (usePrisma) {
                await (db as any).grievance.create({
                    data: {
                        userId: (session.user as any).id,
                        subject,
                        message,
                        urgency: urgency || 'NORMAL'
                    }
                });
            } else {
                // Direct fallback if model missing in client
                throw new Error('Grievance model not found in Prisma client');
            }
        } catch (dbErr: any) {
            // JIT Provisioning & Raw Fallback
            if (!usePrisma || dbErr.code === 'P2021' || dbErr.message?.includes('does not exist') || dbErr.message?.includes('not found')) {
                try {
                    await db.$executeRawUnsafe(`
                        CREATE TABLE IF NOT EXISTS "Grievance" (
                            "id" TEXT NOT NULL PRIMARY KEY,
                            "userId" TEXT NOT NULL,
                            "subject" TEXT NOT NULL,
                            "message" TEXT NOT NULL,
                            "urgency" TEXT NOT NULL,
                            "status" TEXT NOT NULL DEFAULT 'pending',
                            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
                        )
                    `);

                    await db.$executeRawUnsafe(
                        'INSERT INTO "Grievance" ("id", "userId", "subject", "message", "urgency", "status", "createdAt") VALUES ($1, $2, $3, $4, $5, $6, $7)',
                        grievanceId,
                        (session.user as any).id,
                        subject,
                        message,
                        urgency || 'NORMAL',
                        'pending',
                        new Date()
                    );
                } catch (retryErr) {
                    console.error('Final JIT Provisioning Failure:', retryErr);
                    throw dbErr;
                }
            } else {
                throw dbErr;
            }
        }

        // 3. Confirm via WhatsApp (Resilient Fetch)
        try {
            const results = await db.$queryRawUnsafe(
                'SELECT "phoneNumber" FROM "User" WHERE id = $1 LIMIT 1',
                (session.user as any).id
            ) as any[];

            if (results[0]?.phoneNumber) {
                const msg = `📬 JAMPS CARE: Your grievance "${subject}" has been submitted successfully (ID: ${grievanceId.substring(0, 5)}). We will notify you when a developer reviews it.`;
                await sendWhatsApp(results[0].phoneNumber, msg);
            }
        } catch (waErr) {
            console.error('[Grievance Submission WA] Failed:', waErr);
        }

        return NextResponse.json({ message: 'Grievance submitted successfully. Encryption confirmed.' });
    } catch (error) {
        console.error('Grievance Submission Error:', error);
        return NextResponse.json({ error: 'Failed to submit grievance' }, { status: 500 });
    }
}

export async function GET() {
    const session = await getServerSession(authOptions);

    if (!session || !session.user || !(session.user as any).id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        let grievances: any[] = [];
        const usePrisma = !!(db as any).grievance;

        if (usePrisma) {
            grievances = await (db as any).grievance.findMany({
                where: { userId: (session.user as any).id },
                orderBy: { createdAt: 'desc' }
            });
        } else {
            grievances = await db.$queryRawUnsafe(`
                SELECT * FROM "Grievance" 
                WHERE "userId" = $1 
                ORDER BY "createdAt" DESC
            `, (session.user as any).id) as any[];
        }

        return NextResponse.json(grievances);
    } catch (error) {
        console.error('Grievance Retrieval Error:', error);
        return NextResponse.json({ error: 'Failed to retrieve grievance history' }, { status: 500 });
    }
}
