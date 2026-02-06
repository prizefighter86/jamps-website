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
                phoneNumber: true,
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
        const { email, name, bio, avatarUrl, githubUrl, skills, location, website, phoneNumber } = body;

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }

        // Update or Create developer profile
        const updatedDeveloper = await db.developer.upsert({
            where: { email },
            update: {
                name,
                bio,
                avatarUrl,
                githubUrl,
                skills,
                location,
                website,
                phoneNumber,
            },
            create: {
                email,
                username: email.split('@')[0], // Fallback username
                name,
                bio,
                avatarUrl,
                githubUrl,
                skills,
                location,
                website,
                phoneNumber,
                role: 'ADMIN',
                accessLevel: 7
            }
        });

        // Sync to User table if credentials match (bi-directional sync)
        const user = await db.user.findFirst({
            where: {
                OR: [
                    { email: updatedDeveloper.email },
                    { username: updatedDeveloper.username }
                ]
            }
        });

        if (user) {
            await db.user.update({
                where: { id: user.id },
                data: {
                    name,
                    bio,
                    avatarUrl,
                    githubUrl,
                    skills: skills || user.skills, // Preserve skills if not provided
                    location: location || user.location,
                    website: website || user.website,
                    phoneNumber: phoneNumber || user.phoneNumber,
                }
            });
        }

        return NextResponse.json(updatedDeveloper);
    } catch (error) {
        console.error('Developer profile update error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
