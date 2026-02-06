import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../lib/auth';
import db from '../../../lib/db';
import { logSecurityEvent } from '../../../lib/audit';
import { sendWhatsApp } from '../../../lib/whatsapp';

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { productName, description } = await request.json();

        if (!productName) {
            return NextResponse.json({ error: 'Product name required' }, { status: 400 });
        }

        // Save to DB
        // Note: We need to ensure the schema has a 'Request' model.
        // Assuming model name is 'Request' or 'request' mapped.
        // Typically Prisma models are PascalCase.
        // Let's assume I will add `model Request` to schema.
        await db.request.create({
            data: {
                userId: session.user.id,
                productName,
                description,
            }
        });

        await logSecurityEvent(
            'Product Request',
            session.user.email || 'Unknown',
            'INFO',
            { product: productName }
        );

        // Send Email
        // Note: If no email config is present, this will fail or should be skipped if mocking.
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            const transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASS,
                },
            });

            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: process.env.EMAIL_USER, // Routing back to the admin/system email
                subject: `JAMPS REQUEST: ${productName}`,
                text: `SENDER NAME: ${session.user.name || 'N/A'}\nSENDER EMAIL: ${session.user.email}\nPRODUCT: ${productName}\n\nDESCRIPTION:\n${description}`,
            });
        } else {
            console.log("Mock Email Sent:", { productName, user: session.user.email });
        }

        // 3. Confirm via WhatsApp (Resilient Fetch)
        try {
            const results = await db.$queryRawUnsafe(
                'SELECT "phoneNumber" FROM "User" WHERE id = $1 LIMIT 1',
                (session.user as any).id
            ) as any[];

            if (results[0]?.phoneNumber) {
                const waMsg = `📬 JAMPS REGISTRY: Your request for "${productName}" has been received. You will be notified of any status updates.`;
                await sendWhatsApp(results[0].phoneNumber, waMsg);
            }
        } catch (waErr) {
            console.error('[Request Submission WA] Failed:', waErr);
        }

        return NextResponse.json({ message: 'Request submitted successfully' });
    } catch (error: unknown) {
        console.error('Request Error:', error);
        return NextResponse.json({ error: 'Failed to submit request' }, { status: 500 });
    }
}

export async function GET() {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const requests = await db.request.findMany({
            where: { userId: session.user.id },
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json(requests);
    } catch (error) {
        console.error('Fetch Requests Error:', error);
        return NextResponse.json({ error: 'Failed to fetch requests' }, { status: 500 });
    }
}