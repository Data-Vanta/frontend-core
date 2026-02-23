"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ThemeName, themes, getThemeCSSVariables, Theme, AccentColor, accentColors, DEFAULT_ACCENT } from './themes';

const THEME_STORAGE_KEY = 'vanta-theme';
const ACCENT_STORAGE_KEY = 'vanta-accent';

interface ThemeContextType {
    theme: ThemeName;
    setTheme: (theme: ThemeName) => void;
    resolvedTheme: Exclude<ThemeName, 'system'>;
    accentColor: AccentColor;
    setAccentColor: (accent: AccentColor) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/**
 * Get the resolved theme based on system preference
 */
function getSystemTheme(): 'light' | 'dark' {
    if (typeof window === 'undefined') return 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Apply theme CSS variables to document root
 */
function applyTheme(themeName: Exclude<ThemeName, 'system'>, accent: AccentColor) {
    if (typeof document === 'undefined') return;

    const theme = themes[themeName];
    const variables = getThemeCSSVariables(theme, accent);

    const root = document.documentElement;
    Object.entries(variables).forEach(([key, value]) => {
        root.style.setProperty(key, value);
    });

    // Set data attribute for potential CSS selectors
    root.setAttribute('data-theme', themeName);
}

interface ThemeProviderProps {
    children: React.ReactNode;
    defaultTheme?: ThemeName;
}

export function ThemeProvider({ children, defaultTheme = 'dark' }: ThemeProviderProps) {
    const [theme, setThemeState] = useState<ThemeName>(defaultTheme);
    const [resolvedTheme, setResolvedTheme] = useState<Exclude<ThemeName, 'system'>>('dark');
    const [accentColor, setAccentColorState] = useState<AccentColor>(DEFAULT_ACCENT);
    const [mounted, setMounted] = useState(false);

    // Initialize theme and accent from localStorage
    useEffect(() => {
        const storedTheme = localStorage.getItem(THEME_STORAGE_KEY) as ThemeName | null;
        if (storedTheme && (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'blue' || storedTheme === 'gray' || storedTheme === 'system')) {
            setThemeState(storedTheme);
        }

        const storedAccent = localStorage.getItem(ACCENT_STORAGE_KEY);
        if (storedAccent) {
            try {
                const parsed = JSON.parse(storedAccent) as AccentColor;
                if (parsed.color && parsed.hover && parsed.muted) {
                    setAccentColorState(parsed);
                }
            } catch {
                // Use default if parsing fails
            }
        }

        setMounted(true);
    }, []);

    // Resolve theme and apply CSS variables
    useEffect(() => {
        if (!mounted) return;

        const resolved = theme === 'system' ? getSystemTheme() : theme;
        setResolvedTheme(resolved);
        applyTheme(resolved, accentColor);
    }, [theme, accentColor, mounted]);

    // Listen for system theme changes when using 'system' theme
    useEffect(() => {
        if (!mounted || theme !== 'system') return;

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        const handleChange = (e: MediaQueryListEvent) => {
            const newTheme = e.matches ? 'dark' : 'light';
            setResolvedTheme(newTheme);
            applyTheme(newTheme, accentColor);
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, [theme, accentColor, mounted]);

    const setTheme = useCallback((newTheme: ThemeName) => {
        setThemeState(newTheme);
        localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    }, []);

    const setAccentColor = useCallback((newAccent: AccentColor) => {
        setAccentColorState(newAccent);
        localStorage.setItem(ACCENT_STORAGE_KEY, JSON.stringify(newAccent));
        // Apply immediately
        const resolved = theme === 'system' ? getSystemTheme() : theme;
        applyTheme(resolved, newAccent);
    }, [theme]);

    // Apply initial theme immediately to prevent flash
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const storedTheme = localStorage.getItem(THEME_STORAGE_KEY) as ThemeName | null;
            const storedAccent = localStorage.getItem(ACCENT_STORAGE_KEY);

            const initial = storedTheme || defaultTheme;
            const resolved = initial === 'system' ? getSystemTheme() : initial;

            let accent = DEFAULT_ACCENT;
            if (storedAccent) {
                try {
                    const parsed = JSON.parse(storedAccent) as AccentColor;
                    if (parsed.color) accent = parsed;
                } catch { /* use default */ }
            }

            applyTheme(resolved as Exclude<ThemeName, 'system'>, accent);
        }
    }, [defaultTheme]);

    const value: ThemeContextType = {
        theme,
        setTheme,
        resolvedTheme,
        accentColor,
        setAccentColor,
    };

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

/**
 * Hook to access theme context
 */
export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}

/**
 * Get current theme object
 */
export function useThemeObject(): Theme {
    const { resolvedTheme } = useTheme();
    return themes[resolvedTheme];
}

/**
 * Export accent colors for use in components
 */
export { accentColors };
