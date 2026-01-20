import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import db from '@/lib/db';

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
                to: 'prizefighter69420@gmail.com',
                subject: `JAMPS REQUEST: ${productName}`,
                text: `USER: ${session.user.email}\nPRODUCT: ${productName}\n\nDESCRIPTION:\n${description}`,
            });
        } else {
            console.log("Mock Email Sent:", { productName, user: session.user.email });
        }

        return NextResponse.json({ message: 'Request submitted successfully' });
    } catch (error: unknown) {
        console.error('Request Error:', error);
        return NextResponse.json({ error: 'Failed to submit request' }, { status: 500 });
    }
}