import type { TextStyle } from 'react-native';

export const color = {
  ink: '#080808',        // matte black ground
  surface: '#131312',
  raised: '#1D1C1A',
  line: 'rgba(255,255,255,0.10)',
  white: '#FAF8F4',
  muted: '#A8A39B',
  faint: '#8C877F',
  gold: '#D2AE62',
  goldPale: '#F1DEA6',
  goldDeep: '#8F6B2A',
  onGold: '#1B1303',
  burgundy: '#7A1F2E',
  burgundyText: '#F09AA6',
  sage: '#8CC29A',
  // the classic pole, used only for children
  poleRed: '#D8434E',
  poleBlue: '#3E7CC4',
  kids: '#8DBBEA',
  glass: 'rgba(19,19,18,0.72)',
  scrim: 'rgba(0,0,0,0.66)',
  chart: '#B98F36',      // checked for contrast and lightness on `surface`
} as const;

/** Brushed metal: light catches it off-centre. */
export const metal = ['#F1DEA6', '#D2AE62', '#A9803A', '#E0C27C'] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;
export const radius = { sm: 8, md: 14, lg: 22, full: 999 } as const;
/** Content column on tablets and the web. */
export const MAX_WIDTH = 640;
export const MAX_WIDTH_WIDE = 1080;

const serif = 'BodoniModa_500Medium';
const sans = { 400: 'Figtree_400Regular', 500: 'Figtree_500Medium', 600: 'Figtree_600SemiBold' } as const;

export const type = {
  hero: { fontFamily: serif, fontSize: 42, lineHeight: 46, letterSpacing: -0.6 },
  title: { fontFamily: serif, fontSize: 30, lineHeight: 36, letterSpacing: -0.3 },
  section: { fontFamily: serif, fontSize: 22, lineHeight: 28 },
  heading: { fontFamily: sans[600], fontSize: 17, lineHeight: 23 },
  body: { fontFamily: sans[400], fontSize: 16, lineHeight: 24 },
  strong: { fontFamily: sans[600], fontSize: 16, lineHeight: 24 },
  label: { fontFamily: sans[500], fontSize: 14, lineHeight: 20 },
  small: { fontFamily: sans[400], fontSize: 13.5, lineHeight: 19 },
} satisfies Record<string, TextStyle>;
