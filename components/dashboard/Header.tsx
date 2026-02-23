"use client";

import { useState } from "react";
import { IconPlus, IconChevronDown } from "./Icons";
import ImportModal from "./ImportModal";
import { useTheme } from "@/lib/ThemeContext";
import { ThemeName } from "@/lib/themes";

interface HeaderProps {
    currentDataset?: { id: string; name: string } | null;
    onDatasetChange?: (dataset: { id: string; name: string }) => void;
}

// Theme icons component
const ThemeIcon = ({ theme }: { theme: string }) => {
    switch (theme) {
        case 'light':
            return (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="5" />
                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
            );
        case 'dark':
            return (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
            );
        case 'blue':
            return (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                </svg>
            );
        case 'gray':
            return (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                </svg>
            );
        default:
            return (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                    <path d="M8 21h8M12 17v4" />
                </svg>
            );
    }
};

const themeOptions: { name: ThemeName; label: string }[] = [
    { name: 'light', label: 'Light' },
    { name: 'dark', label: 'Dark' },
    { name: 'blue', label: 'Blue' },
    { name: 'gray', label: 'Gray' },
    { name: 'system', label: 'System' },
];

export default function Header({ currentDataset, onDatasetChange }: HeaderProps) {
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
    const { theme, setTheme, resolvedTheme } = useTheme();

    const handleImportSuccess = (file: { id: string; name: string }) => {
        onDatasetChange?.(file);
    };

    const handleThemeChange = (newTheme: ThemeName) => {
        setTheme(newTheme);
        setIsThemeMenuOpen(false);
    };

    const currentThemeLabel = themeOptions.find(t => t.name === theme)?.label || 'Theme';

    return (
        <>
            <header className="h-16 border-b border-[var(--border-secondary)] bg-[var(--bg-primary)]/80 backdrop-blur-md sticky top-0 z-40 flex items-center justify-between px-6">
                {/* Left: Title & Context */}
                <div className="flex items-center gap-4">
                    <h1 className="text-[var(--text-primary)] font-bold text-lg tracking-wide" style={{ fontFamily: "var(--font-heading)" }}>
                        Chat Analytics
                    </h1>
                    <div className="h-4 w-[1px] bg-[var(--border-primary)]" />

                    {/* Dataset Selector */}
                    <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-primary)] hover:border-[var(--border-hover)] transition-colors group">
                        <span className={`w-2 h-2 rounded-full transition-colors ${currentDataset ? "bg-[var(--accent)]" : "bg-[var(--text-muted)] group-hover:bg-[var(--accent)]"}`} />
                        <span className="text-xs font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] max-w-[200px] truncate">
                            {currentDataset?.name || "No dataset selected"}
                        </span>
                        <IconChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
                    </button>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-3">
                    {/* Theme Toggle */}
                    <div className="relative">
                        <button
                            onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)}
                            className="h-9 px-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-primary)] hover:border-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all flex items-center gap-2"
                            title="Change theme"
                        >
                            <ThemeIcon theme={resolvedTheme} />
                            <span className="text-xs font-medium hidden sm:inline">{currentThemeLabel}</span>
                            <IconChevronDown className="w-3 h-3" />
                        </button>

                        {/* Theme Dropdown */}
                        {isThemeMenuOpen && (
                            <>
                                {/* Backdrop */}
                                <div
                                    className="fixed inset-0 z-40"
                                    onClick={() => setIsThemeMenuOpen(false)}
                                />

                                {/* Menu */}
                                <div className="absolute right-0 top-12 z-50 w-40 bg-[var(--bg-secondary)] border border-[var(--border-primary)] rounded-xl shadow-xl overflow-hidden">
                                    {themeOptions.map((option) => (
                                        <button
                                            key={option.name}
                                            onClick={() => handleThemeChange(option.name)}
                                            className={`w-full px-4 py-2.5 flex items-center gap-3 text-left text-sm transition-colors ${theme === option.name
                                                    ? 'bg-[var(--accent-muted)] text-[var(--accent)]'
                                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                                                }`}
                                        >
                                            <ThemeIcon theme={option.name} />
                                            <span>{option.label}</span>
                                            {theme === option.name && (
                                                <svg className="ml-auto w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <polyline points="20 6 9 17 4 12" />
                                                </svg>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>

                    <button className="h-9 px-4 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-primary)] hover:border-[var(--border-hover)] text-xs font-semibold text-[var(--text-primary)] transition-colors">
                        Export
                    </button>
                    <button
                        onClick={() => setIsImportOpen(true)}
                        className="h-9 px-4 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-xs font-bold transition-colors flex items-center gap-2 shadow-[0_0_10px_var(--accent-muted)]"
                    >
                        <IconPlus className="w-3.5 h-3.5" />
                        <span>Import Excel</span>
                    </button>
                </div>
            </header>

            <ImportModal
                isOpen={isImportOpen}
                onClose={() => setIsImportOpen(false)}
                onSuccess={handleImportSuccess}
            />
        </>
    );
}
