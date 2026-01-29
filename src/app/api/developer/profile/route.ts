import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const email = searchParams.get('email');

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }

        const developer = await db.developer.findUnique({
            where: { email },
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
                role: true,
                accessLevel: true,
                createdAt: true,
            }
        });

        if (!developer) {
            return NextResponse.json({ error: 'Developer not found' }, { status: 404 });
        }

        return NextResponse.json(developer);
    } catch (error) {
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const { email, name, bio, avatarUrl, githubUrl, skills, location, website } = body;

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }

        // Update developer profile
        const updatedDeveloper = await db.developer.update({
            where: { email },
            data: {
                name,
                bio,
                avatarUrl,
                githubUrl,
                skills,
                location,
                website,
            }
        });

        // Sync to User table if username matches
        const user = await db.user.findUnique({
            where: { username: updatedDeveloper.username }
        });

        if (user) {
            await db.user.update({
                where: { username: updatedDeveloper.username },
                data: {
                    name,
                    bio,
                    avatarUrl,
                    githubUrl,
                    skills,
                    location,
                    website,
                }
            });
        }

        return NextResponse.json(updatedDeveloper);
    } catch (error) {
        console.error('Developer profile update error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
