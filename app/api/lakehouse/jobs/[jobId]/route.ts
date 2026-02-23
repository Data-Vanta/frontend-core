import { NextRequest, NextResponse } from 'next/server';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ jobId: string }> }
) {
    try {
        const lakehouseUrl = process.env.NEXT_PUBLIC_LAKEHOUSE_URL || 'http://localhost:8080/api/v1';
        const { jobId } = await params;

        const response = await fetch(`${lakehouseUrl}/jobs/${jobId}`);
        const data = await response.json();

        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error('Proxy job status error:', error);
        return NextResponse.json(
            { error: 'Failed to get job status', message: String(error) },
            { status: 500 }
        );
    }
}
