/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./components/**/*.{js,vue,ts}",
        "./features/**/*.{js,vue,ts}",
        "./layouts/**/*.vue",
        "./pages/**/*.vue",
        "./plugins/**/*.{js,ts}",
        "./app.vue",
    ],
    darkMode: "class",
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
                mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
            },
            /* Spec 019 — Institutional Typographic Scale */
            fontSize: {
                'display': ['3.5rem', { lineHeight: '1.08', letterSpacing: '-0.035em', fontWeight: '700' }],
                'page-title': ['1.75rem', { lineHeight: '1.2', letterSpacing: '-0.025em', fontWeight: '700' }],
                'section-title': ['1.125rem', { lineHeight: '1.35', letterSpacing: '-0.015em', fontWeight: '600' }],
                'card-title': ['0.9375rem', { lineHeight: '1.4', letterSpacing: '-0.01em', fontWeight: '600' }],
                'kpi': ['1.75rem', { lineHeight: '1.15', letterSpacing: '-0.025em', fontWeight: '600' }],
                'body': ['0.875rem', { lineHeight: '1.55', letterSpacing: '0em' }],
                'caption': ['0.75rem', { lineHeight: '1.45', letterSpacing: '0.005em' }],
                'micro': ['0.6875rem', { lineHeight: '1.35', letterSpacing: '0.06em', fontWeight: '600' }],
            },
            colors: {
                border: {
                    DEFAULT: '#e4e4e7',
                    dark: '#27272a',
                    subtle: '#f4f4f5',
                    'subtle-dark': '#18181b',
                },
                background: {
                    DEFAULT: '#f8fafc',
                    dark: '#07080c',
                    subtle: '#f1f5f9',
                    'subtle-dark': '#0d1017',
                },
                foreground: {
                    DEFAULT: '#09090b',
                    dark: '#fafafa',
                    muted: '#71717a',
                    'muted-dark': '#a1a1aa',
                },
                gray: {
                    750: '#2d3748',
                    850: '#171f2d',
                },
                trading: {
                    primary: '#09090b',
                    secondary: '#27272a',
                    success: '#10b981',
                    error: '#ef4444',
                    warning: '#f59e0b',
                    info: '#0284c7',
                }
            },
            boxShadow: {
                subtle: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
                card: "0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.04)",
                dropdown: "0 12px 32px -4px rgba(0, 0, 0, 0.14), 0 4px 12px -2px rgba(0, 0, 0, 0.06)",
                modal: "0 24px 64px -12px rgba(0, 0, 0, 0.36)",
                'glass-surface': "0 4px 24px -6px rgba(0, 0, 0, 0.08), inset 0 1px 0 0 rgba(255, 255, 255, 0.7)",
                'glass-surface-dark': "0 8px 32px -8px rgba(0, 0, 0, 0.55), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)",
                'glass-elevated': "0 16px 40px -8px rgba(0, 0, 0, 0.16), inset 0 1px 0 0 rgba(255, 255, 255, 0.85)",
                'glass-elevated-dark': "0 20px 48px -10px rgba(0, 0, 0, 0.7), inset 0 1px 0 0 rgba(255, 255, 255, 0.12)",
                'glass-overlay': "0 28px 72px -12px rgba(0, 0, 0, 0.28), inset 0 1px 0 0 rgba(255, 255, 255, 0.9)",
                'glass-overlay-dark': "0 32px 80px -12px rgba(0, 0, 0, 0.85), inset 0 1px 0 0 rgba(255, 255, 255, 0.14)",
                'button-primary': "0 1px 2px 0 rgba(0, 0, 0, 0.08), inset 0 1px 0 0 rgba(255, 255, 255, 0.16)",
            },
            borderRadius: {
                'xs': '4px',
                'sm': '6px',
                'md': '8px',
                'lg': '10px',
                'xl': '12px',
                '2xl': '16px',
            }
        },
    },
    plugins: [],
}
