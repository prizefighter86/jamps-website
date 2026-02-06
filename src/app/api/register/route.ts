import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { logSecurityEvent } from '@/lib/audit';

export async function POST(request: Request) {
    try {
        const { email, password, name, username, phoneNumber } = await request.json();

        if (!email || !password || !username) {
            return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
        }

        // Check for existing user
        const existing = await db.user.findFirst({
            where: {
                OR: [
                    { email },
                    { username }
                ]
            }
        });

        if (existing) {
            return NextResponse.json({ error: 'User already exists' }, { status: 400 });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await db.user.create({
            data: {
                email,
                username,
                password: hashedPassword,
                name: name || username,
                phoneNumber
            },
        });

        // Log security event for new registration
        await logSecurityEvent('User Signup', email, 'INFO', { username, method: 'Direct Registration', hasPhoneNumber: !!phoneNumber });

        return NextResponse.json({ message: 'User created' });
    } catch (error: any) {
        console.error('Registration Error:', error);
        return NextResponse.json({
            error: 'Internal error',
            details: error?.message || 'Check server logs for details'
        }, { status: 500 });
    }
}
