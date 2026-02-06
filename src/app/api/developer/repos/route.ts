import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sendWhatsApp } from '@/lib/whatsapp';
import db from '@/lib/db';

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        const devEmailHeader = request.headers.get('x-developer-email');

        // Allow NextAuth session OR Developer Header
        if (!session?.user && !devEmailHeader) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
        const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

        // 1. Fetch GitHub Repos
        const result = await octokit.rest.repos.listForOrg({
            org,
            type: 'all',
            sort: 'updated',
            per_page: 100
        });
        const repositories = result.data;

        // 2. Fetch Local Metadata (using raw SQL because client generation is out of sync)
        let metaDocs: any[] = [];
        try {
            metaDocs = await db.$queryRawUnsafe(`SELECT * FROM "StoreMetadata"`);
        } catch (e) {
            console.error('[API Repos] Metadata Query Failed:', e);
        }

        const metaMap = new Map();
        metaDocs.forEach((m: any) => {
            if (m.repoName) metaMap.set(m.repoName.toLowerCase(), m);
        });

        // 3. Identity Resolution
        const currentUserEmail = (session?.user?.email || devEmailHeader)?.toLowerCase();
        const currentUsername = currentUserEmail?.split('@')[0];
        const currentUserId = (session?.user as any)?.id;

        const isOwnerOf = (meta: any) => {
            if (!meta || !meta.owner) return false;
            const targetOwner = String(meta.owner).toLowerCase();
            return (
                (currentUserId && targetOwner === String(currentUserId).toLowerCase()) ||
                (currentUserEmail && targetOwner === currentUserEmail) ||
                (currentUsername && targetOwner === currentUsername)
            );
        };

        // Fetch all identities for display name resolution
        const developers = await db.developer.findMany({ select: { username: true, email: true, name: true } });
        const users = await db.user.findMany({ select: { username: true, email: true, name: true, id: true } });

        const resolveAuthorName = (owner: string | null) => {
            if (!owner || owner === 'null' || owner === '') return 'JAMPS System';
            const ownerLower = owner.toLowerCase();
            const dev = developers.find(d => d.email.toLowerCase() === ownerLower || d.username.toLowerCase() === ownerLower);
            if (dev) return dev.name || dev.username;
            const user = users.find(u => u.email.toLowerCase() === ownerLower || u.username.toLowerCase() === ownerLower || u.id.toLowerCase() === ownerLower);
            if (user) return user.name || user.username;
            return owner.includes('@') ? owner.split('@')[0] : owner;
        };

        // 4. Filter & Enrich
        const systemRepos = ['jmaps_preview', 'jamps_identity', 'identity-assets', 'jamps-config'];
        const publicSystemWhitelist = ['jamps-core', 'neon-grid', 'jamps-nexus', 'jamps-global'];

        const formattedRepos = repositories
            .filter((repo: any) => !systemRepos.includes(repo.name.toLowerCase()))
            .map((repo: any) => {
                const meta = metaMap.get(repo.name.toLowerCase()) || {};
                const isOwner = isOwnerOf(meta);
                const rawOwner = meta.owner === 'null' ? null : (meta.owner || null);
                const hasOwner = !!rawOwner;

                return {
                    name: meta.customName || repo.name,
                    originalName: repo.name,
                    isOwner: isOwner,
                    hasOwner: hasOwner,
                    ownerId: rawOwner,
                    authorName: resolveAuthorName(rawOwner),
                    tech: repo.language || 'HTML/JS',
                    description: meta.additionalInfo || repo.description || 'No description provided.',
                    updated_at: repo.updated_at,
                    url: repo.html_url,
                    imageUrl: meta.imageUrl || null,
                    status: repo.private ? 'Private' : 'Public'
                };
            })
            // STRICT CORE FILTER:
            .filter((p: any) => {
                // RULE 1: If I own it, I see it.
                if (p.isOwner) return true;

                // RULE 2: If someone else owns it, I definitely DON'T see it (Privacy).
                if (p.hasOwner) return false;

                // RULE 3: If it has NO metadata/owner, it's either an "Unclaimed Dev Repo" or a "System Repo".
                // Per user request, dev-posted repos should NOT show as unclaimed.
                // So we only show Unclaimed items if they are on the official System Whitelist.
                return publicSystemWhitelist.includes(p.originalName.toLowerCase());
            });

        // Sort: My creations first
        formattedRepos.sort((a, b) => (b.isOwner ? 1 : 0) - (a.isOwner ? 1 : 0));

        return NextResponse.json(formattedRepos);
    } catch (error: any) {
        console.error('[API Repos] GET Error:', error.message);
        return NextResponse.json({ error: 'Failed to sync repository index' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const { name, description, isPrivate, files } = await request.json();

        if (!name) {
            return NextResponse.json({ error: 'Repository name is required' }, { status: 400 });
        }

        const octokit = new Octokit({ auth: token });

        // Create the repository
        const { data: newRepo } = await octokit.request('POST /orgs/{org}/repos', {
            org: org,
            name: name,
            description: description || '',
            private: isPrivate || false,
            auto_init: true
        });

        // If files were provided, push them to the repository
        if (files && Array.isArray(files) && files.length > 0) {
            for (const file of files) {
                try {
                    await octokit.rest.repos.createOrUpdateFileContents({
                        owner: org,
                        repo: name,
                        path: file.path,
                        message: `Initial commit: ${file.path}`,
                        content: file.content, // Should be base64
                        branch: newRepo.default_branch || 'main'
                    });
                } catch (fileError) {
                    console.error(`Error uploading file ${file.path}:`, fileError);
                }
            }
        }

        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);
        const ownerIdentity = (performer as any).email || (performer as any).username || (performer as any).id;

        // 1b. Robust Ownership Claim using Authoritative GitHub Name
        try {
            const finalRepoName = newRepo.name; // Use the actual name GitHub assigned
            await db.$executeRawUnsafe(`
                INSERT INTO "StoreMetadata" ("repoName", "owner", "customName", "additionalInfo") 
                VALUES ($1, $2, $3, $4)
                ON CONFLICT("repoName") DO UPDATE SET 
                    "owner" = EXCLUDED."owner",
                    "customName" = EXCLUDED."customName",
                    "additionalInfo" = EXCLUDED."additionalInfo"
            `, finalRepoName, ownerIdentity, name, description || '');
            console.log(`[API Repos] Ownership verified for ${finalRepoName} as ${ownerIdentity}`);
        } catch (dbErr: any) {
            console.error('[API Repos] Metadata Claim Failed:', dbErr.message);
        }

        await logSecurityEvent(
            'Repository Addition',
            getIdentity(request, performer.email || session?.user?.email || 'dev-console'),
            'INFO',
            {
                repo: name,
                moduleName: name,
                changes: `Repository "${name}" created. ${description ? 'Description: ' + description : ''}`,
                description: description,
                private: isPrivate,
                fileCount: files?.length || 0,
                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                creatorName: performer.username,
                affectedUser: performer.username
            }
        );

        // 2. WhatsApp Notification (New)
        try {
            // Robust fetch via raw SQL to bypass client sync issues
            const results = await db.$queryRawUnsafe(`
                SELECT "phoneNumber" FROM "Developer" WHERE email = $1
                UNION
                SELECT "phoneNumber" FROM "User" WHERE email = $1
                LIMIT 1
            `, performer.email) as any[];

            if (results[0]?.phoneNumber) {
                const waBody = `📦 JAMPS REGISTRY: Success! New product "${name}" has been registered. It is now live in the store.`;
                await sendWhatsApp(results[0].phoneNumber, waBody);
            }
        } catch (waErr) {
            console.error('[Creation WhatsApp] Failed:', waErr);
        }

        return NextResponse.json({
            message: 'Repository created successfully',
            repo: newRepo
        });
    } catch (error: any) {
        console.error('Error creating GitHub repo:', error);
        return NextResponse.json({
            error: 'Failed to create repository',
            details: error.response?.data?.message || error.message
        }, { status: 500 });
    }
}
