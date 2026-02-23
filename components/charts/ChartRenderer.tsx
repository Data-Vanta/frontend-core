'use client';

import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import type { ChartSpec } from '@/lib/chartTypes';
import { chartSpecToEChartsOption, isBigNumberChart } from '@/lib/chartAdapter';
import { CHART_COLORS } from '@/lib/chartTypes';

// Dynamic import for SSR compatibility
const ReactECharts = dynamic(() => import('echarts-for-react'), {
    ssr: false,
    loading: () => (
        <div className="h-64 flex items-center justify-center bg-[#111] rounded-xl">
            <div className="w-6 h-6 border-2 border-[#BCFF3C]/30 border-t-[#BCFF3C] rounded-full animate-spin" />
        </div>
    ),
});

interface ChartRendererProps {
    chart: ChartSpec;
    height?: number | string;
    className?: string;
}

/**
 * Unified chart renderer component using ECharts
 * Supports all chart types defined in chartTypes.ts
 */
export default function ChartRenderer({ chart, height = 280, className = '' }: ChartRendererProps) {
    const chartType = chart.chart_type || chart.type || 'bar_chart';
    const labels = chart.data?.labels || [];
    const datasets = chart.data?.datasets || [];
    const primaryData = datasets[0]?.data || [];

    // Generate ECharts option
    const option = useMemo(() => {
        try {
            return chartSpecToEChartsOption(chart);
        } catch (error) {
            console.error('[ChartRenderer] Failed to generate chart option:', error);
            return null;
        }
    }, [chart]);

    // Handle Big Number chart types specially
    if (isBigNumberChart(chartType)) {
        return (
            <BigNumberChart
                value={primaryData[0]}
                change={primaryData[1]}
                label={labels[0]}
                showTrendline={chartType === 'big_number_with_trendline'}
                data={primaryData}
                className={className}
            />
        );
    }

    // Fallback if no data
    if (labels.length === 0 && primaryData.length === 0) {
        return (
            <div className={`bg-[#111] border border-[#222] rounded-xl p-6 ${className}`}>
                <div className="flex flex-col items-center justify-center text-[#666] h-40">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-2">
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <path d="M7 17l4-4 4 4" />
                        <path d="M12 9l4-4" />
                    </svg>
                    <span className="text-sm">No data available</span>
                </div>
            </div>
        );
    }

    // Fallback if option generation failed
    if (!option) {
        return <FallbackChart labels={labels} data={primaryData} className={className} />;
    }

    return (
        <div className={`bg-[#111] border border-[#222] rounded-xl overflow-hidden ${className}`}>
            <div className="flex justify-between items-center px-4 py-3 border-b border-[#1a1a1a]">
                <h4 className="text-white font-medium text-sm">{chart.title || chartType}</h4>
                <span className="px-2 py-1 rounded-md bg-[#1a1a1a] text-[#888] text-xs">{chartType}</span>
            </div>
            <ReactECharts
                option={option}
                style={{ height: typeof height === 'number' ? `${height}px` : height }}
                opts={{ renderer: 'canvas' }}
                notMerge={true}
                lazyUpdate={true}
            />
        </div>
    );
}

/**
 * Big Number display component
 */
function BigNumberChart({
    value,
    change,
    label,
    showTrendline,
    data,
    className,
}: {
    value?: number;
    change?: number;
    label?: string;
    showTrendline?: boolean;
    data: number[];
    className?: string;
}) {
    const displayValue = typeof value === 'number' ? value.toLocaleString() : label || 'N/A';
    const changeValue = typeof change === 'number' ? change : 0;
    const isPositive = changeValue >= 0;

    return (
        <div className={`bg-[#111] border border-[#222] rounded-xl p-6 ${className}`}>
            <div className="text-center">
                <div className="text-4xl font-bold text-[#BCFF3C] mb-2">{displayValue}</div>
                {typeof change === 'number' && (
                    <div className={`text-sm ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                        {isPositive ? '↑' : '↓'} {Math.abs(changeValue).toFixed(1)}%
                    </div>
                )}
                {showTrendline && data.length > 1 && (
                    <div className="mt-4 h-12">
                        <MiniTrendline data={data} />
                    </div>
                )}
            </div>
        </div>
    );
}

/**
 * Mini trendline SVG for big number with trendline
 */
function MiniTrendline({ data }: { data: number[] }) {
    if (data.length < 2) return null;

    const maxVal = Math.max(...data, 1);
    const minVal = Math.min(...data, 0);
    const range = maxVal - minVal || 1;
    const width = 100;
    const height = 40;

    const points = data.map((val, idx) => {
        const x = (idx / (data.length - 1)) * width;
        const y = height - ((val - minVal) / range) * height;
        return `${x},${y}`;
    }).join(' ');

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
            <polyline
                points={points}
                fill="none"
                stroke="#BCFF3C"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/**
 * Fallback chart when ECharts fails
 */
function FallbackChart({
    labels,
    data,
    className,
}: {
    labels: string[];
    data: number[];
    className?: string;
}) {
    const maxValue = Math.max(...data, 1);

    return (
        <div className={`bg-[#111] border border-[#222] rounded-xl p-4 ${className}`}>
            <div className="flex justify-between items-center mb-4">
                <h4 className="text-white font-medium text-sm">Chart</h4>
                <span className="px-2 py-1 rounded-md bg-yellow-500/20 text-yellow-400 text-xs">Fallback</span>
            </div>
            <div className="space-y-2">
                {labels.slice(0, 10).map((label, idx) => {
                    const val = data[idx] ?? 0;
                    return (
                        <div key={`${idx}-${label}`} className="flex items-center gap-3">
                            <div className="w-20 text-xs text-[#888] truncate">{label}</div>
                            <div className="flex-1 h-5 bg-[#1a1a1a] rounded overflow-hidden">
                                <div
                                    className="h-full rounded transition-all duration-300"
                                    style={{
                                        width: `${Math.min(100, (val / maxValue) * 100)}%`,
                                        backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                                    }}
                                />
                            </div>
                            <div className="w-16 text-xs text-white text-right">{val.toLocaleString()}</div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
