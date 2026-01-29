import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import { logSecurityEvent } from '@/lib/audit';

export async function GET(request: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const repo = searchParams.get('repo');
    const owner = 'JAMPS-Ltd';

    if (!repo) return NextResponse.json({ error: 'Repository name required' }, { status: 400 });

    if (!process.env.GITHUB_TOKEN) {
        return NextResponse.json({ error: 'Server configuration error: Token missing' }, { status: 500 });
    }

    try {
        console.log(`Attempting to download ${owner}/${repo}...`);

        // Fetch the zipball from GitHub
        // Using direct fetch because octokit.rest.repos.downloadZipballArchive returns arrayBuffer or redirect which can be tricky to stream directly
        const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/zipball`, {
            headers: {
                'Authorization': `Bearer ${process.env.GITHUB_TOKEN}`,
                'Accept': 'application/vnd.github+json',
                'User-Agent': 'JAMPS-App'
            },
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('GitHub Download Error:', response.status, errorText);

            if (response.status === 404) return NextResponse.json({ error: 'Repository not found or private' }, { status: 404 });
            return NextResponse.json({ error: 'Failed to fetch zip from GitHub' }, { status: response.status });
        }

        // Stream the response back to client
        // @ts-ignore: response.body is a ReadableStream which NextResponse accepts

        await logSecurityEvent('Product Download', session.user?.email || 'Unknown', 'INFO', { product: repo });

        return new NextResponse(response.body, {
            headers: {
                'Content-Type': 'application/zip',
                'Content-Disposition': `attachment; filename="${repo}.zip"; filename*=UTF-8''${encodeURIComponent(repo || 'download')}.zip`,
            },
        });

    } catch (error: any) {
        console.error('Download Proxy Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
