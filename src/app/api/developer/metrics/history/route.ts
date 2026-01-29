// Centralized History Store - [REFRESH_1645]
import { NextResponse } from 'next/server';
import { getLatestMetrics } from '@/lib/metrics';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'DATABASE';

    try {
        const history = await getLatestMetrics(type);
        return NextResponse.json(history);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 });
    }
}
