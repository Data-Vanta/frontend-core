"use client";

import { useState, useEffect } from "react";
import { useDashboard } from "@/components/dashboard/DashboardLayout";
import { IconFile, IconPlus } from "@/components/dashboard/Icons";

interface DatasetFile {
    id: string;
    name: string;
    tableName: string;
    projectId: string;
    status: string;
    createdAt: string;
    source: 'lakehouse' | 'user-auth';
}

export default function FilesPage() {
    const { user, setCurrentDataset } = useDashboard();
    const [files, setFiles] = useState<DatasetFile[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const lakehouseUrl = process.env.NEXT_PUBLIC_LAKEHOUSE_URL || "http://localhost:8080/api/v1";

    useEffect(() => {
        const fetchFiles = async () => {
            try {
                // For now, show locally stored datasets from localStorage
                // In a full implementation, this would query datalakehouse for user's tables
                const storedDatasets = localStorage.getItem("datasets");
                if (storedDatasets) {
                    setFiles(JSON.parse(storedDatasets));
                }
                setLoading(false);
            } catch (err) {
                setError("Failed to load files");
                setLoading(false);
            }
        };

        fetchFiles();
    }, []);

    const handleSelectDataset = (file: DatasetFile) => {
        setCurrentDataset({
            id: file.id,
            name: file.name,
            projectId: file.projectId,
            tableName: file.tableName,
            source: file.source
        });
        // Navigate to dashboard to start chatting
        window.location.href = "/dashboard";
    };

    return (
        <div className="flex-1 p-8">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-white mb-2">Files & Datasets</h1>
                        <p className="text-gray-400">Manage your uploaded data files and datasets</p>
                    </div>
                </div>

                {/* Loading State */}
                {loading && (
                    <div className="flex items-center justify-center py-20">
                        <div className="animate-spin w-8 h-8 border-2 border-[#C3FF13] border-t-transparent rounded-full"></div>
                    </div>
                )}

                {/* Error State */}
                {error && (
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400">
                        {error}
                    </div>
                )}

                {/* Empty State */}
                {!loading && !error && files.length === 0 && (
                    <div className="bg-[#1a1a1a] rounded-2xl border border-gray-800 p-12 text-center">
                        <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                            <IconFile className="w-8 h-8 text-gray-500" />
                        </div>
                        <h3 className="text-xl font-semibold text-white mb-2">No files yet</h3>
                        <p className="text-gray-400 mb-6">
                            Upload a CSV file to get started with data analysis
                        </p>
                        <button
                            onClick={() => window.location.href = "/dashboard"}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-[#C3FF13] text-black font-bold rounded-xl hover:bg-[#a6e828] transition-all"
                        >
                            <IconPlus className="w-5 h-5" />
                            Go to Dashboard
                        </button>
                    </div>
                )}

                {/* Files Grid */}
                {!loading && !error && files.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {files.map((file) => (
                            <div
                                key={file.id}
                                onClick={() => handleSelectDataset(file)}
                                className="bg-[#1a1a1a] hover:bg-[#222222] border border-gray-800 hover:border-[#C3FF13]/30 rounded-xl p-5 cursor-pointer transition-all group"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 bg-[#C3FF13]/10 rounded-lg flex items-center justify-center">
                                        <IconFile className="w-6 h-6 text-[#C3FF13]" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-semibold text-white truncate group-hover:text-[#C3FF13] transition-colors">
                                            {file.name}
                                        </h3>
                                        <p className="text-sm text-gray-400 truncate">
                                            Table: {file.tableName}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Project: {file.projectId}
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-4 pt-4 border-t border-gray-800 flex items-center justify-between">
                                    <span className={`text-xs px-2 py-1 rounded-full ${file.status === 'completed'
                                            ? 'bg-green-500/10 text-green-400'
                                            : 'bg-yellow-500/10 text-yellow-400'
                                        }`}>
                                        {file.status || 'Ready'}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                        {file.source === 'lakehouse' ? 'Lakehouse' : 'Local'}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
