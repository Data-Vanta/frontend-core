"use client";

import { useState, useRef, useCallback } from "react";
import { IconPlus } from "./Icons";
import { useDashboard } from "./DashboardLayout";

interface ImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (dataset: { id: string; name: string; jobId: string; projectId: string; tableName: string; source: 'lakehouse' }) => void;
}

export default function ImportModal({ isOpen, onClose, onSuccess }: ImportModalProps) {
    const { user } = useDashboard();
    const [isDragging, setIsDragging] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [tableName, setTableName] = useState("");
    const [projectId, setProjectId] = useState("default_project");
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [uploadStatus, setUploadStatus] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Datalakehouse API URL (port 8080)
    const lakehouseUrl = process.env.NEXT_PUBLIC_LAKEHOUSE_URL || "http://localhost:8080/api/v1";

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile) {
            validateAndSetFile(droppedFile);
        }
    }, []);

    const validateAndSetFile = (f: File) => {
        setError(null);
        const validTypes = [
            "text/csv",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ];
        // Also accept by extension for edge cases
        const validExtensions = ['.csv', '.xls', '.xlsx'];
        const hasValidType = validTypes.includes(f.type);
        const hasValidExt = validExtensions.some(ext => f.name.toLowerCase().endsWith(ext));

        if (!hasValidType && !hasValidExt) {
            setError("Please upload a CSV or Excel file (.csv, .xls, .xlsx)");
            return;
        }
        if (f.size > 100 * 1024 * 1024) {
            setError("File size must be less than 100MB");
            return;
        }
        setFile(f);
        // Auto-generate table name from filename (normalize underscores)
        if (!tableName) {
            const nameWithoutExt = f.name.replace(/\.(csv|xls|xlsx)$/i, '');
            // Replace non-alphanumeric with underscore, collapse multiple underscores, trim edges
            const normalized = nameWithoutExt
                .replace(/[^a-zA-Z0-9_]/g, '_')
                .replace(/_+/g, '_')  // Collapse multiple underscores
                .replace(/^_|_$/g, '') // Trim leading/trailing underscores
                .toLowerCase();
            setTableName(normalized);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            validateAndSetFile(selectedFile);
        }
    };

    const pollJobStatus = async (jobId: string): Promise<boolean> => {
        const maxAttempts = 60; // 60 seconds max
        let attempts = 0;

        while (attempts < maxAttempts) {
            try {
                // Poll via Next.js proxy to avoid CORS
                const res = await fetch(`/api/lakehouse/jobs/${jobId}`);
                const json = await res.json();

                if (json.status === 'completed') {
                    setUploadStatus('Upload completed!');
                    return true;
                } else if (json.status === 'failed') {
                    throw new Error(json.message || 'Upload processing failed');
                }

                setUploadStatus(`Processing: ${json.status}...`);
                await new Promise(resolve => setTimeout(resolve, 1000));
                attempts++;
            } catch (err) {
                throw err;
            }
        }
        throw new Error('Upload timeout - please try again');
    };

    const handleUpload = async () => {
        if (!file || !tableName.trim()) return;

        if (!user?.id) {
            setError("User not authenticated. Please refresh and try again.");
            return;
        }

        setUploading(true);
        setError(null);
        setUploadStatus("Uploading file...");

        try {
            // Build multipart form data for datalakehouse
            const formData = new FormData();
            formData.append("file", file);
            formData.append("userId", user.id);
            formData.append("projectId", projectId.trim() || "default_project");
            formData.append("tableName", tableName.trim());

            // Upload via Next.js proxy to avoid CORS
            const res = await fetch(`/api/lakehouse/upload`, {
                method: "POST",
                body: formData,
            });

            const json = await res.json();

            if (!res.ok) {
                throw new Error(json.message || json.error || "Upload failed");
            }

            const jobId = json.jobId;
            setUploadStatus("Processing data...");

            // Poll for completion
            await pollJobStatus(jobId);

            // Success - pass back full dataset info for lakehouse
            onSuccess({
                id: jobId,
                name: tableName.trim(),
                jobId: jobId,
                projectId: projectId.trim() || "default_project",
                tableName: tableName.trim(),
                source: 'lakehouse'
            });

            // Reset form
            setFile(null);
            setTableName("");
            setUploadStatus(null);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed");
            setUploadStatus(null);
        } finally {
            setUploading(false);
        }
    };

    const handleClose = () => {
        if (!uploading) {
            setFile(null);
            setTableName("");
            setError(null);
            setUploadStatus(null);
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-[var(--backdrop)] backdrop-blur-sm"
                onClick={handleClose}
            />

            {/* Modal */}
            <div className="relative bg-[var(--bg-secondary)] border border-[var(--border-primary)] rounded-2xl w-full max-w-lg p-6 shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-[var(--text-primary)]" style={{ fontFamily: "var(--font-heading)" }}>
                        Import Data
                    </h2>
                    <button
                        onClick={handleClose}
                        disabled={uploading}
                        className="w-8 h-8 rounded-lg bg-[var(--bg-tertiary)] hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Drop Zone */}
                <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => !uploading && fileInputRef.current?.click()}
                    className={`
                        border-2 border-dashed rounded-xl p-8 text-center transition-all
                        ${uploading ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
                        ${isDragging
                            ? "border-[var(--accent)] bg-[var(--accent-muted)]"
                            : file
                                ? "border-[var(--accent)]/50 bg-[var(--bg-tertiary)]"
                                : "border-[var(--border-primary)] hover:border-[var(--border-hover)] bg-[var(--bg-tertiary)]"
                        }
                    `}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,.xls,.xlsx"
                        onChange={handleFileSelect}
                        className="hidden"
                        disabled={uploading}
                    />

                    {file ? (
                        <div className="space-y-2">
                            <div className="w-12 h-12 rounded-xl bg-[var(--accent-muted)] mx-auto flex items-center justify-center">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
                                    <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                                    <polyline points="13 2 13 9 20 9" />
                                </svg>
                            </div>
                            <p className="text-[var(--text-primary)] font-medium">{file.name}</p>
                            <p className="text-[var(--text-muted)] text-sm">{(file.size / 1024).toFixed(1)} KB</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="w-12 h-12 rounded-xl bg-[var(--bg-hover)] mx-auto flex items-center justify-center">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="17 8 12 3 7 8" />
                                    <line x1="12" y1="3" x2="12" y2="15" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-[var(--text-primary)] font-medium">Drop your file here</p>
                                <p className="text-[var(--text-muted)] text-sm mt-1">or click to browse</p>
                            </div>
                            <p className="text-[var(--text-muted)] text-xs">Supports CSV, XLS, XLSX (max 100MB)</p>
                        </div>
                    )}
                </div>

                {/* Table Name Input */}
                {file && (
                    <div className="mt-4 space-y-3">
                        <div>
                            <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">Table Name *</label>
                            <input
                                type="text"
                                value={tableName}
                                onChange={(e) => setTableName(e.target.value.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase())}
                                placeholder="e.g., sales_data"
                                disabled={uploading}
                                className="w-full h-11 px-4 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-colors disabled:opacity-50 placeholder:text-[var(--text-muted)]"
                            />
                            <p className="text-[var(--text-muted)] text-xs mt-1">Only letters, numbers, and underscores</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">Project ID</label>
                            <input
                                type="text"
                                value={projectId}
                                onChange={(e) => setProjectId(e.target.value.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase())}
                                placeholder="default_project"
                                disabled={uploading}
                                className="w-full h-11 px-4 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-colors disabled:opacity-50 placeholder:text-[var(--text-muted)]"
                            />
                        </div>
                    </div>
                )}

                {/* Status */}
                {uploadStatus && (
                    <div className="mt-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
                        {uploadStatus}
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="mt-4 p-3 rounded-lg bg-[var(--error-bg)] border border-[var(--error)]/20 text-[var(--error)] text-sm">
                        {error}
                    </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 mt-6">
                    <button
                        onClick={handleClose}
                        disabled={uploading}
                        className="flex-1 h-11 rounded-xl bg-[var(--bg-tertiary)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-medium transition-colors disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={!file || !tableName.trim() || uploading}
                        className={`
                            flex-1 h-11 rounded-xl font-bold transition-all flex items-center justify-center gap-2
                            ${file && tableName.trim() && !uploading
                                ? "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)]"
                                : "bg-[var(--bg-hover)] text-[var(--text-muted)] cursor-not-allowed"
                            }
                        `}
                    >
                        {uploading ? (
                            <>
                                <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                                Processing...
                            </>
                        ) : (
                            <>
                                <IconPlus className="w-4 h-4" />
                                Import
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
