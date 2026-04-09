/**
 * Neckly Dynamic Color System
 * All screen colors are defined here.
 * Toggle darkMode in settings to switch palettes.
 */

export type ColorPalette = typeof dark;

export const dark = {
  // Backgrounds
  bg: '#101c22',
  card: '#1c2327',
  cardBorder: '#283339',
  elevated: '#283339',

  // Text
  textPrimary: '#ffffff',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  textDim: '#64748b',

  // Accent
  primary: '#13a4ec',
  primaryFaded: 'rgba(19,164,236,0.1)',

  // Status
  success: '#22c55e',
  successFaded: 'rgba(34,197,94,0.1)',
  successBorder: 'rgba(34,197,94,0.3)',
  warning: '#f59e0b',
  warningFaded: 'rgba(245,158,11,0.1)',
  warningBorder: 'rgba(245,158,11,0.3)',
  danger: '#ef4444',
  dangerFaded: 'rgba(239,68,68,0.1)',
  dangerBorder: 'rgba(239,68,68,0.3)',
  trend: '#34d399',

  // Controls
  trackOff: '#283339',
  gaugeTrack: '#283339',
  iconDefault: '#9BA1A6',

  // Tab bar
  tabBg: '#1c2327',
  tabBorder: '#283339',
  tabActive: '#13a4ec',
  tabInactive: '#9db0b9',

  // Status bar
  statusBar: 'light' as const,
};

export const light: ColorPalette = {
  // Backgrounds
  bg: '#f1f5f9',
  card: '#ffffff',
  cardBorder: '#e2e8f0',
  elevated: '#e2e8f0',

  // Text
  textPrimary: '#0f172a',
  textSecondary: '#334155',
  textMuted: '#64748b',
  textDim: '#94a3b8',

  // Accent
  primary: '#0d8ecf',
  primaryFaded: 'rgba(13,142,207,0.1)',

  // Status
  success: '#16a34a',
  successFaded: 'rgba(22,163,74,0.08)',
  successBorder: 'rgba(22,163,74,0.25)',
  warning: '#d97706',
  warningFaded: 'rgba(217,119,6,0.08)',
  warningBorder: 'rgba(217,119,6,0.25)',
  danger: '#dc2626',
  dangerFaded: 'rgba(220,38,38,0.08)',
  dangerBorder: 'rgba(220,38,38,0.25)',
  trend: '#059669',

  // Controls
  trackOff: '#cbd5e1',
  gaugeTrack: '#e2e8f0',
  iconDefault: '#64748b',

  // Tab bar
  tabBg: '#ffffff',
  tabBorder: '#e2e8f0',
  tabActive: '#0d8ecf',
  tabInactive: '#94a3b8',

  // Status bar
  statusBar: 'dark' as const,
};
