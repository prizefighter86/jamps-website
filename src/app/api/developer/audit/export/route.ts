import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import * as XLSX from 'xlsx';

export async function GET() {
    try {
        // We use dynamic import for prisma to avoid issues if the client is being regenerated
        // But since db is already imported, we'll try to use it.
        const logs = await db.securityLog.findMany({
            orderBy: { createdAt: 'desc' }
        });

        // Prepare data for Excel
        const data = logs.map((log: any) => ({
            'Event ID': log.id,
            'Timestamp': log.createdAt.toISOString(),
            'Local Time': new Date(log.createdAt).toLocaleString(),
            'Event Type': log.event,
            'Origin/User': log.origin,
            'Security Level': log.level,
            'Details': log.details || 'No additional data'
        }));

        // Create workbook and worksheet
        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Security Logs');

        // Generate buffer
        const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

        return new NextResponse(excelBuffer, {
            status: 200,
            headers: {
                'Content-Disposition': 'attachment; filename="JAMPS_Security_Audit_Logs.xlsx"',
                'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            },
        });
    } catch (error) {
        console.error('Export Error:', error);
        return NextResponse.json({ error: 'Failed to generate audit export' }, { status: 500 });
    }
}
