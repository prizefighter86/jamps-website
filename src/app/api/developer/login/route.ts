import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { logSecurityEvent } from '@/lib/audit';

export async function POST(request: Request) {
    try {
        const { username, name, password } = await request.json();

        if (!username || !name || !password) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Secret password check
        if (password !== '#sarahsps') {
            await logSecurityEvent('Unauthorized Dev Login Attempt', username, 'WARNING', { reason: 'Invalid secret' });
            return NextResponse.json({ error: 'Invalid Developer Secret' }, { status: 401 });
        }

        // Check if developer already exists
        let developer = await db.developer.findFirst({
            where: { username }
        });

        if (!developer) {
            // Try to find a user with this username to get their email
            const user = await db.user.findFirst({
                where: { username }
            });

            // If user exists, use their email, else generate one
            const email = user ? user.email : `${username}@jamps.ltd`;

            // Check if a developer with this email already exists
            const existingDevByEmail = await db.developer.findUnique({
                where: { email }
            });

            if (existingDevByEmail) {
                // If developer exists by email (but different username), use the existing profile
                developer = existingDevByEmail;

                // Optional: Update name if it's currently null
                if (!developer.name && name) {
                    await db.developer.update({
                        where: { id: developer.id },
                        data: { name }
                    });
                }
            } else {
                // Create new developer profile
                developer = await db.developer.create({
                    data: {
                        username,
                        name,
                        email,
                        role: 'ADMIN',
                        accessLevel: 7, // Elevated
                    }
                });
                await logSecurityEvent('Developer Identity Promoted', email, 'INFO', { username, method: 'Secret Key Elevation' });
            }
        } else {
            await logSecurityEvent('Dev Login', developer.email, 'INFO', { username });
        }

        // Update last active for whomever we found/created
        await db.developer.update({
            where: { id: developer.id },
            data: { lastActive: new Date() }
        });

        return NextResponse.json({
            message: 'Developer access granted',
            developer: {
                id: developer.id,
                username: developer.username,
                email: developer.email,
                name: developer.name,
                role: developer.role
            }
        });

    } catch (error: any) {
        console.error('Dev Auth Error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
