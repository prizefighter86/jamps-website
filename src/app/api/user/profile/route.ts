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

        const user = await db.user.findUnique({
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
                createdAt: true,
            }
        });

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json(user);
    } catch (error) {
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
        const { name, bio, avatarUrl, location, website, githubUrl, skills } = body;

        // Update user profile
        const updatedUser = await db.user.update({
            where: { email: session.user.email },
            data: {
                name,
                bio,
                avatarUrl,
                location,
                website,
                githubUrl,
                skills,
            }
        });

        // Sync to Developer table if username matches
        const developer = await db.developer.findUnique({
            where: { username: updatedUser.username }
        });

        if (developer) {
            await db.developer.update({
                where: { username: updatedUser.username },
                data: {
                    name,
                    bio,
                    avatarUrl,
                    location,
                    website,
                    githubUrl,
                    skills,
                }
            });
        }

        return NextResponse.json(updatedUser);
    } catch (error) {
        console.error('Profile update error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
