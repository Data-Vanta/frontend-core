import { NextRequest, NextResponse } from 'next/server';

// Force Node.js runtime for file upload handling (Edge runtime has limitations)
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
    const lakehouseUrl = process.env.NEXT_PUBLIC_LAKEHOUSE_URL || 'http://localhost:8080/api/v1';

    try {
        // Get the form data from the incoming request
        const formData = await request.formData();

        // Forward to datalakehouse
        const response = await fetch(`${lakehouseUrl}/upload`, {
            method: 'POST',
            body: formData,
        });

        // Read the response body as text first to handle parse errors
        const responseText = await response.text();

        // Try to parse as JSON
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            console.error('[upload] Failed to parse backend response as JSON');
            return NextResponse.json(
                {
                    error: 'Invalid response from datalakehouse',
                    details: responseText.substring(0, 200),
                    status: response.status
                },
                { status: 502 }
            );
        }

        if (!response.ok) {
            console.error('[upload] Backend returned error:', response.status);
            return NextResponse.json(data, { status: response.status });
        }

        return NextResponse.json(data);
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);

        console.error('[upload] Proxy error:', errorMessage);

        // Detect specific error types
        let userMessage = 'Failed to connect to datalakehouse';
        let statusCode = 500;

        if (errorMessage.includes('ECONNREFUSED') || errorMessage.includes('fetch failed')) {
            userMessage = `Cannot connect to datalakehouse at ${lakehouseUrl}. Is the backend running?`;
            statusCode = 503;
        } else if (errorMessage.includes('ENOTFOUND')) {
            userMessage = `Cannot resolve datalakehouse host. Check NEXT_PUBLIC_LAKEHOUSE_URL in .env.local`;
            statusCode = 503;
        } else if (errorMessage.includes('timeout')) {
            userMessage = 'Connection to datalakehouse timed out';
            statusCode = 504;
        }

        return NextResponse.json(
            {
                error: userMessage,
                message: errorMessage,
            },
            { status: statusCode }
        );
    }
}

