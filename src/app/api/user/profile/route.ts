import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import db from '@/lib/db';

export async function GET() {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        let user: any = null;
        try {
            user = await db.user.findUnique({
                where: { email: session.user.email },
                select: {
                    id: true,
                    email: true,
                    username: true,
                    name: true,
                    bio: true,
                    avatarUrl: true,
                    location: true,
                    website: true,
                    githubUrl: true,
                    skills: true,
                    phoneNumber: true,
                    createdAt: true,
                } as any
            });
        } catch (dbErr) {
            console.warn('[Profile API] Prisma client out of sync, falling back to raw query');
            const rawUsers = await db.$queryRawUnsafe(
                'SELECT id, email, username, name, bio, "avatarUrl", location, website, "githubUrl", skills, "phoneNumber", "createdAt" FROM "User" WHERE email = $1 LIMIT 1',
                session.user.email
            ) as any[];
            user = rawUsers[0] || null;
        }

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json(user);
    } catch (error) {
        console.error('Profile GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { name, bio, avatarUrl, location, website, githubUrl, skills, phoneNumber } = body;

        let updatedUser: any = null;
        try {
            // Attempt standard Prisma update
            updatedUser = await db.user.update({
                where: { email: session.user.email },
                data: {
                    name,
                    bio,
                    avatarUrl,
                    location,
                    website,
                    githubUrl,
                    skills,
                    phoneNumber,
                } as any
            });
        } catch (dbErr) {
            console.warn('[Profile PATCH] Prisma client out of sync, falling back to raw update');
            await db.$executeRawUnsafe(
                'UPDATE "User" SET name = $1, bio = $2, "avatarUrl" = $3, location = $4, website = $5, "githubUrl" = $6, skills = $7, "phoneNumber" = $8 WHERE email = $9',
                name, bio, avatarUrl, location, website, githubUrl, skills, phoneNumber, session.user.email
            );

            // Re-fetch the user after raw update to satisfy the rest of the logic
            const rawUsers = await db.$queryRawUnsafe(
                'SELECT * FROM "User" WHERE email = $1 LIMIT 1',
                session.user.email
            ) as any[];
            updatedUser = rawUsers[0];
        }

        if (!updatedUser) {
            return NextResponse.json({ error: 'Failed to update or retrieve user' }, { status: 500 });
        }

        // Sync to Developer table if credentials match (bi-directional sync)
        try {
            const developer = await db.developer.findFirst({
                where: {
                    OR: [
                        { email: updatedUser.email },
                        { username: updatedUser.username }
                    ]
                }
            });

            if (developer) {
                await db.developer.update({
                    where: { id: developer.id },
                    data: {
                        name,
                        bio,
                        avatarUrl,
                        location,
                        website,
                        githubUrl,
                        skills,
                        phoneNumber,
                    } as any
                });
            }
        } catch (devSyncErr) {
            console.warn('[Profile Sync] Dev table sync failed, attempting raw update');
            await db.$executeRawUnsafe(
                'UPDATE "Developer" SET name = $1, bio = $2, "avatarUrl" = $3, location = $4, website = $5, "githubUrl" = $6, skills = $7, "phoneNumber" = $8 WHERE email = $9 OR username = $10',
                name, bio, avatarUrl, location, website, githubUrl, skills, phoneNumber, updatedUser.email, updatedUser.username
            );
        }

        return NextResponse.json(updatedUser);
    } catch (error) {
        console.error('Profile update error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
