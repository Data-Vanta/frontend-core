"use client";

import { useState, useRef, useEffect } from "react";
import { useDashboard } from "@/components/dashboard/DashboardLayout";
import ChartRenderer from "@/components/charts/ChartRenderer";

interface Message {
    role: "user" | "assistant";
    content: string;
    isLoading?: boolean;
    hasChart?: boolean;
}

interface Insight {
    type: 'kpi' | 'bullet' | 'warning' | 'success';
    label?: string;
    value?: string | number;
    icon?: string;
    text?: string;
    severity?: string;
}

interface ChartSpec {
    id: string;
    type: string;
    title: string;
    chart_id?: string;
    chart_type?: string;
    encoding?: {
        x?: string;
        y?: string;
        color?: string;
    };
    data?: {
        labels?: string[];
        datasets?: Array<{
            label: string;
            data: number[];
            backgroundColor?: string[];
        }>;
        resultData?: unknown[];
        rowCount?: number;
    };
}

interface TablePreview {
    fileName: string;
    columns: string[];
    rows: unknown[][];
    totalRows: number;
    totalColumns: number;
}

type TabType = "charts" | "table" | "insights";

export default function DashboardPage() {
    const { currentDataset } = useDashboard();
    const [messages, setMessages] = useState<Message[]>([
        { role: "assistant", content: "Hello! I'm Vanta. Import an Excel file to start analyzing your data." }
    ]);
    const [inputValue, setInputValue] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<TabType>("charts");
    const [chartSpecs, setChartSpecs] = useState<ChartSpec[]>([]);
    const [insights, setInsights] = useState<Insight[]>([]);
    const [tablePreview, setTablePreview] = useState<TablePreview | null>(null);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const chatEndRef = useRef<HTMLDivElement>(null);

    const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";
    const chartApiUrl = process.env.NEXT_PUBLIC_CHART_API_URL || "http://127.0.0.1:8000";

    // Scroll to bottom when new messages arrive
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Load chat session if sessionId is in localStorage
    useEffect(() => {
        const loadSession = async () => {
            const storedSessionId = localStorage.getItem("currentSessionId");
            if (!storedSessionId) return;

            try {
                const token = localStorage.getItem("authToken") || "";
                const res = await fetch(`${apiUrl}/chat/sessions/${storedSessionId}/messages`, {
                    headers: { "x-auth-token": token }
                });

                if (res.ok) {
                    const json = await res.json();
                    const loadedMessages = json.data || [];
                    if (loadedMessages.length > 0) {
                        setMessages(loadedMessages.map((m: { role: string; content: string }) => ({
                            role: m.role,
                            content: m.content
                        })));
                        setSessionId(storedSessionId);
                        // Keep sessionId in state for persistence
                        console.log('[ChatPersistence] Loaded session:', storedSessionId, 'with', loadedMessages.length, 'messages');
                    }
                }
                // DON'T remove sessionId - keep it for the entire session
                // localStorage.removeItem("currentSessionId"); // REMOVED
            } catch (error) {
                console.error("Error loading chat session:", error);
            }
        };

        loadSession();
    }, [apiUrl]);

    // Load file preview when dataset changes
    useEffect(() => {
        if (currentDataset?.id) {
            // Check if this is a lakehouse dataset
            if (currentDataset.source === 'lakehouse' && currentDataset.projectId && currentDataset.tableName) {
                fetchLakehousePreview(currentDataset.id, currentDataset.projectId, currentDataset.tableName);
            } else {
                fetchFilePreview(currentDataset.id);
            }
        } else {
            setTablePreview(null);
            setChartSpecs([]);
            setInsights([]);
        }
    }, [currentDataset]);

    const fetchFilePreview = async (fileId: string) => {
        try {
            const token = localStorage.getItem("authToken") || "";
            const res = await fetch(`${apiUrl}/chat/preview/${fileId}?limit=50`, {
                headers: { "x-auth-token": token }
            });

            if (res.ok) {
                const json = await res.json();
                setTablePreview(json.data);
            }
        } catch (error) {
            console.error("Error fetching file preview:", error);
        }
    };

    // Fetch preview for lakehouse datasets (data stored in MinIO)
    // Uses Next.js proxy to add auth token
    const fetchLakehousePreview = async (jobId: string, projectId: string, tableName: string) => {
        try {
            const token = localStorage.getItem("authToken") || "";
            // Use Next.js proxy to add auth and avoid CORS
            const url = `/api/chat/preview/lakehouse/${jobId}?projectId=${encodeURIComponent(projectId)}&tableName=${encodeURIComponent(tableName)}&limit=50`;
            console.log('[Preview] Fetching lakehouse preview via proxy:', { jobId, projectId, tableName });

            const res = await fetch(url, {
                headers: { "x-auth-token": token }
            });

            if (res.ok) {
                const json = await res.json();
                console.log('[Preview] Lakehouse preview data:', json.data);
                setTablePreview(json.data);
            } else {
                const errorText = await res.text();
                console.error('[Preview] Lakehouse preview error:', res.status, errorText);
            }
        } catch (error) {
            console.error("Error fetching lakehouse preview:", error);
        }
    };
    const generateCharts = async (prompt: string, projectId: string, tableName: string) => {
        // Debug: Log environment and request details
        console.log('[Chart-API] Using proxy route /api/chart/execute-prompt');
        console.log('[Chart-API] Request payload:', { prompt, projectId, tableName });

        try {
            const requestBody = {
                user_prompts: [prompt],
                project_id: projectId,
                table_name: tableName
            };
            console.log('[Chart-API] Full request body:', JSON.stringify(requestBody));

            // Use Next.js proxy to avoid CORS issues
            const res = await fetch('/api/chart/execute-prompt', {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestBody)
            });

            console.log('[Chart-API] Response status:', res.status, res.statusText);

            if (res.ok) {
                const json = await res.json();
                console.log('[Chart-API] Raw response:', JSON.stringify(json, null, 2));

                if (json.charts && json.charts.length > 0) {
                    console.log('[Chart-API] Charts found:', json.charts.length);
                    console.log('[Chart-API] First chart data sample:', json.charts[0]?.data);
                    // Transform Chart-API response to our ChartSpec format
                    // Chart-API now returns {labels: [...], datasets: [{data: [...]}]} format
                    const transformedCharts: ChartSpec[] = json.charts.map((chart: { chart_id?: string; chart_type?: string; encoding?: { x?: string; y?: string }; data?: { labels?: string[]; datasets?: Array<{ label?: string; data?: number[]; backgroundColor?: string[] }>; resultData?: unknown[] } }, idx: number) => ({
                        id: chart.chart_id || `chart-${Date.now()}-${idx}`,
                        type: chart.chart_type || 'bar',
                        title: `${chart.chart_type || 'Chart'} - ${chart.encoding?.y || 'Data'}`,
                        chart_id: chart.chart_id,
                        chart_type: chart.chart_type,
                        encoding: chart.encoding,
                        // Use Chart.js format directly if available, fallback to legacy format
                        data: chart.data?.labels ? {
                            labels: chart.data.labels,
                            datasets: chart.data.datasets || []
                        } : {
                            labels: [],
                            datasets: []
                        }
                    }));
                    console.log('[Chart-API] Transformed charts:', transformedCharts);
                    // Don't add charts here - they are added in handleSendMessage to avoid duplication
                    return transformedCharts;
                } else {
                    console.log('[Chart-API] No charts in response. Response keys:', Object.keys(json));
                }
            } else {
                const errorText = await res.text();
                console.error('[Chart-API] Error response:', errorText);
            }
            return null;
        } catch (error) {
            console.error("[Chart-API] Fetch error:", error);
            console.error("[Chart-API] This could be: CORS blocked, server not running, or network issue");
            return null;
        }
    };

    const handleSendMessage = async (content: string) => {
        if (!content.trim() || isLoading) return;

        // Add user message
        const userMessage: Message = { role: "user", content: content.trim() };
        setMessages(prev => [...prev, userMessage]);
        setInputValue("");
        setIsLoading(true);

        // Add loading message
        setMessages(prev => [...prev, { role: "assistant", content: "", isLoading: true }]);

        try {
            let reply = "";
            let newCharts: ChartSpec[] = [];
            let newInsights: Insight[] = [];
            let newSessionId = sessionId;

            // Check if dataset is from lakehouse
            const dataset = currentDataset as { source?: string; projectId?: string; tableName?: string } | null;
            const isLakehouse = dataset?.source === 'lakehouse' && dataset?.projectId && dataset?.tableName;

            if (isLakehouse) {
                // Use Chart-API for lakehouse datasets
                const charts = await generateCharts(
                    content.trim(),
                    dataset.projectId!,
                    dataset.tableName!
                );

                if (charts && charts.length > 0) {
                    newCharts = charts;
                    reply = `I've generated ${charts.length} chart(s) based on your query. Check the Charts panel to see the visualizations.`;
                } else {
                    reply = `I received your request about the ${dataset.tableName} table. The Chart-API processed it but didn't return any charts. Try a more specific request like "show sales by region" or "compare revenue across categories".`;
                }

                // SAVE lakehouse messages to backend for persistence
                try {
                    const token = localStorage.getItem("authToken") || "";
                    const saveRes = await fetch(`${apiUrl}/chat`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "x-auth-token": token
                        },
                        body: JSON.stringify({
                            message: content.trim(),
                            fileId: currentDataset?.id || null,
                            sessionId: sessionId,
                            // Include chart info for persistence
                            chartSpecs: newCharts,
                            reply: reply
                        })
                    });
                    const saveJson = await saveRes.json();
                    if (saveRes.ok && saveJson.data?.sessionId) {
                        newSessionId = saveJson.data.sessionId;
                        // Store in localStorage for page refresh
                        if (newSessionId) {
                            localStorage.setItem("currentSessionId", newSessionId);
                        }
                        console.log('[ChatPersistence] Saved lakehouse message to session:', newSessionId);
                    }
                } catch (saveError) {
                    console.warn('[ChatPersistence] Failed to save message to backend:', saveError);
                }
            } else {
                // Fall back to user-auth chat for local files
                const token = localStorage.getItem("authToken") || "";
                const res = await fetch(`${apiUrl}/chat`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-auth-token": token
                    },
                    body: JSON.stringify({
                        message: content.trim(),
                        fileId: currentDataset?.id || null,
                        sessionId: sessionId
                    })
                });

                const json = await res.json();

                if (!res.ok) {
                    throw new Error(json.message || "Failed to process message");
                }

                const data = json.data;
                reply = data.reply;
                newCharts = data.chartSpecs || [];
                newInsights = data.insights || [];
                newSessionId = data.sessionId || sessionId;
            }

            // Store sessionId for subsequent messages AND localStorage for persistence
            if (newSessionId && !sessionId) {
                setSessionId(newSessionId);
                // Save to localStorage for persistence across page refresh
                localStorage.setItem("currentSessionId", newSessionId);
                console.log('[ChatPersistence] New session created:', newSessionId);
            } else if (newSessionId && newSessionId !== sessionId) {
                setSessionId(newSessionId);
                localStorage.setItem("currentSessionId", newSessionId);
            }

            // Update charts and insights
            if (newCharts && newCharts.length > 0) {
                setChartSpecs(prev => [...prev, ...newCharts]);
            }
            if (newInsights && newInsights.length > 0) {
                setInsights(newInsights);
            }

            // Replace loading message with actual response
            setMessages(prev => {
                const newMessages = [...prev];
                newMessages[newMessages.length - 1] = {
                    role: "assistant",
                    content: reply,
                    hasChart: newCharts && newCharts.length > 0
                };
                return newMessages;
            });

            // Switch to appropriate tab if new content
            if (newCharts && newCharts.length > 0) {
                setActiveTab("charts");
            } else if (newInsights && newInsights.length > 0) {
                setActiveTab("insights");
            }

        } catch (error) {
            setMessages(prev => {
                const newMessages = [...prev];
                newMessages[newMessages.length - 1] = {
                    role: "assistant",
                    content: error instanceof Error ? error.message : "Sorry, I encountered an error processing your request."
                };
                return newMessages;
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage(inputValue);
        }
    };

    const handleChipClick = (chip: string) => {
        handleSendMessage(chip);
    };

    const tabs: { id: TabType; label: string }[] = [
        { id: "charts", label: "Charts" },
        { id: "table", label: "Table" },
        { id: "insights", label: "Insights" },
    ];

    const kpiInsights = insights.filter(i => i.type === 'kpi');
    const bulletInsights = insights.filter(i => i.type === 'bullet' || i.type === 'warning' || i.type === 'success');

    return (
        <div className="h-[calc(100vh-64px)] grid grid-cols-12 gap-0 overflow-hidden">

            {/* Left Panel: Chat */}
            <section className="col-span-12 lg:col-span-7 flex flex-col border-r border-[var(--border-secondary)] bg-[var(--bg-primary)] h-full overflow-hidden">

                {/* Chat History */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`
                max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed
                ${msg.role === 'user'
                                    ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] rounded-br-none'
                                    : 'bg-[var(--bg-secondary)] border border-[var(--border-primary)] text-[var(--text-secondary)] rounded-bl-none shadow-sm'}
              `}>
                                {msg.isLoading ? (
                                    <div className="flex items-center gap-2">
                                        <div className="flex gap-1">
                                            <span className="w-2 h-2 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                            <span className="w-2 h-2 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                            <span className="w-2 h-2 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                        </div>
                                        <span className="text-[var(--text-muted)]">Analyzing...</span>
                                    </div>
                                ) : (
                                    <div>
                                        <span className="whitespace-pre-wrap">{msg.content}</span>
                                        {msg.hasChart && (
                                            <button
                                                onClick={() => setActiveTab("charts")}
                                                className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--accent-muted)] border border-[var(--accent)]/30 text-[var(--accent)] text-xs font-medium hover:bg-[var(--accent)]/20 transition-colors"
                                            >
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <rect x="3" y="3" width="18" height="18" rx="2" />
                                                    <path d="M3 9h18M9 21V9" />
                                                </svg>
                                                View Chart →
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 border-t border-[var(--border-secondary)] bg-[var(--bg-primary)]">
                    <div className="relative">
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={currentDataset ? "Ask something about your data..." : "Import a dataset to start chatting..."}
                            disabled={isLoading}
                            className="w-full h-12 pl-4 pr-12 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/50 transition-all placeholder:text-[var(--text-muted)] disabled:opacity-50"
                        />
                        <button
                            onClick={() => handleSendMessage(inputValue)}
                            disabled={!inputValue.trim() || isLoading}
                            className="absolute right-2 top-2 h-8 w-8 rounded-lg bg-[var(--accent)] grid place-items-center text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 2L11 13" />
                                <path d="M22 2L15 22L11 13L2 9L22 2Z" />
                            </svg>
                        </button>
                    </div>
                    <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                        {["Summarize this data", "Create a chart", "Find anomalies", "Show me trends"].map(chip => (
                            <button
                                key={chip}
                                onClick={() => handleChipClick(chip)}
                                disabled={isLoading || !currentDataset}
                                className="px-3 py-1.5 rounded-full border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors whitespace-nowrap disabled:opacity-50"
                            >
                                {chip}
                            </button>
                        ))}
                    </div>
                </div>

            </section>

            {/* Right Panel: Visualization */}
            <section className="col-span-12 lg:col-span-5 bg-[var(--bg-primary)] flex flex-col h-screen overflow-hidden">
                {/* Tabs */}
                <div className="h-12 border-b border-[var(--border-secondary)] flex items-center px-4 gap-6">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`h-full border-b-2 text-sm font-medium transition-colors ${activeTab === tab.id
                                ? "border-[var(--accent)] text-[var(--text-primary)]"
                                : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                }`}
                        >
                            {tab.label}
                            {tab.id === "charts" && chartSpecs.length > 0 && (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-[var(--accent-muted)] text-[var(--accent)] text-[10px]">
                                    {chartSpecs.length}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-y-auto">
                    {/* Charts Tab */}
                    {activeTab === "charts" && (
                        <div className="p-4 space-y-4">
                            {chartSpecs.length > 0 ? (
                                chartSpecs.map((chart, chartIdx) => (
                                    <ChartRenderer
                                        key={`${chart.id || 'chart'}-${chartIdx}-${chart.chart_type || chart.type}`}
                                        chart={chart}
                                        height={300}
                                    />
                                ))
                            ) : (
                                <div className="flex flex-col items-center justify-center text-[var(--text-muted)] p-8 text-center min-h-[400px]">
                                    <div className="w-16 h-16 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-primary)] mb-4 grid place-items-center">
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                            <line x1="3" y1="9" x2="21" y2="9" />
                                            <line x1="9" y1="21" x2="9" y2="9" />
                                        </svg>
                                    </div>
                                    <h3 className="text-[var(--text-primary)] font-medium mb-1">No charts yet</h3>
                                    <p className="text-sm max-w-xs">Ask Vanta to create a chart from your data.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Table Tab */}
                    {activeTab === "table" && (
                        <div className="p-4">
                            {tablePreview ? (
                                <div className="rounded-xl border border-[var(--border-primary)] overflow-hidden">
                                    <div className="bg-[var(--bg-secondary)] px-4 py-3 border-b border-[var(--border-primary)] flex justify-between items-center">
                                        <h3 className="text-[var(--text-primary)] font-medium text-sm">{tablePreview.fileName}</h3>
                                        <span className="text-[var(--text-muted)] text-xs">
                                            {tablePreview.totalRows} rows × {tablePreview.totalColumns} cols
                                        </span>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="bg-[var(--bg-tertiary)]">
                                                    {tablePreview.columns.map((col, idx) => (
                                                        <th key={idx} className="px-4 py-3 text-left text-[var(--text-muted)] font-medium border-b border-[var(--border-primary)] whitespace-nowrap">
                                                            {col}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {tablePreview.rows.slice(0, 20).map((row, rowIdx) => (
                                                    <tr key={rowIdx} className={rowIdx % 2 === 0 ? 'bg-[var(--bg-primary)]' : 'bg-[var(--bg-tertiary)]'}>
                                                        {/* Support both array rows and object rows */}
                                                        {Array.isArray(row)
                                                            ? (row as unknown[]).map((cell, cellIdx) => (
                                                                <td key={cellIdx} className="px-4 py-2 text-[var(--text-secondary)] border-b border-[var(--border-secondary)] whitespace-nowrap">
                                                                    {String(cell ?? '—')}
                                                                </td>
                                                            ))
                                                            : tablePreview.columns.map((col, cellIdx) => (
                                                                <td key={cellIdx} className="px-4 py-2 text-[var(--text-secondary)] border-b border-[var(--border-secondary)] whitespace-nowrap">
                                                                    {String((row as Record<string, unknown>)[col] ?? '—')}
                                                                </td>
                                                            ))
                                                        }
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    {tablePreview.rows.length > 20 && (
                                        <div className="px-4 py-2 bg-[var(--bg-tertiary)] text-center text-[var(--text-muted)] text-xs">
                                            Showing 20 of {tablePreview.totalRows} rows
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center text-[var(--text-muted)] p-8 text-center min-h-[400px]">
                                    <p className="text-sm">Import a dataset to see the table view.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Insights Tab */}
                    {activeTab === "insights" && (
                        <div className="p-4 space-y-4">
                            {kpiInsights.length > 0 || bulletInsights.length > 0 ? (
                                <>
                                    {/* KPI Cards */}
                                    {kpiInsights.length > 0 && (
                                        <div className="grid grid-cols-2 gap-3">
                                            {kpiInsights.map((kpi, idx) => (
                                                <div key={idx} className="bg-[var(--bg-secondary)] border border-[var(--border-primary)] rounded-xl p-4">
                                                    <div className="text-lg mb-1">{kpi.icon}</div>
                                                    <div className="text-[var(--text-muted)] text-xs">{kpi.label}</div>
                                                    <div className="text-[var(--text-primary)] font-bold text-lg">{kpi.value}</div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Bullet Insights */}
                                    {bulletInsights.length > 0 && (
                                        <div className="bg-[var(--bg-secondary)] border border-[var(--border-primary)] rounded-xl p-4">
                                            <h4 className="text-[var(--text-primary)] font-medium text-sm mb-3">Analysis Insights</h4>
                                            <ul className="space-y-2">
                                                {bulletInsights.map((insight, idx) => (
                                                    <li key={idx} className={`text-sm flex items-start gap-2 ${insight.type === 'warning' ? 'text-[var(--warning)]' :
                                                        insight.type === 'success' ? 'text-[var(--success)]' : 'text-[var(--text-secondary)]'
                                                        }`}>
                                                        <span>{insight.type === 'warning' ? '⚠️' : insight.type === 'success' ? '✅' : '•'}</span>
                                                        <span>{insight.text}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </>
                            ) : currentDataset ? (
                                <div className="flex flex-col items-center justify-center text-[var(--text-muted)] p-8 text-center min-h-[400px]">
                                    <p className="text-sm">Ask Vanta to analyze your data for insights.</p>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center text-[var(--text-muted)] p-8 text-center min-h-[400px]">
                                    <p className="text-sm">Import a dataset to see insights.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </section>

        </div>
    );
}
