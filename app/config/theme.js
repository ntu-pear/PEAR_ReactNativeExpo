import { StyleSheet } from 'react-native';
// PEAR tablet redesign: theme tokens.
// Source of truth: CLAUDE.md "design guide" (Colours, Fonts, Shape and spacing).
// Never repeat raw hex values in screens; import from here.
// colors.js and typography.js map their legacy keys onto these tokens.

export const palette = {
  // Core
  primary: '#0F8F8A', // primary buttons (LOGIN, RESET, SAVE, EDIT), Generate
  primaryEdge: '#0B6F6A', // 2px bottom edge on primary buttons
  primaryStrong: '#0F766E', // active tab underline, selected borders, links, icons
  primaryText: '#0F5C57', // text on teal tints
  primaryTint: '#E6F4F2', // selected list rows, icon tiles
  primaryTint2: '#D9F1EE', // "In progress" blocks, Yes pill
  primarySoft: '#7CC4BA', // decorative (login background leaves)
  background: '#F6F8F8', // screen background
  surface: '#FFFFFF', // cards, top bar, bottom bar
  border: '#E5E7EB', // card borders, dividers
  borderField: '#D1D5DB', // input borders
  borderControl: '#AEB4BD', // toolbar buttons / search bar (readable on bright tablets)
  divider: '#EEF0F2', // row separators inside cards
  text: '#111827',
  text2: '#374151', // labels
  text3: '#4B5563', // secondary text
  muted: '#6B7280', // captions, inactive icons, "Not available"
  subtle: '#9CA3AF', // placeholders
  fieldFill: '#F3F4F6', // search fields
  track: '#EEF2F2', // segmented toggle track
  navActive: '#F0605D', // active bottom-bar item (coral)
  now: '#DC2626', // current-time line, today marker text, required asterisk
  todayFill: '#FEE2E2', // today circle on calendar
  danger: '#B42318', // No pill, Missed
  dangerTint: '#FEE4E2',
  cancelBorder: '#E5484D', // CANCEL outline
  cancelText: '#C62828',
  warning: '#B45309', // Due badge text, caregiver warning icon, Continue
  warningTint: '#FEF3C7',
  warningStrip: '#FFF7E6', // inline caregiver warning strip
  warningStripBorder: '#F5D08A',
  favouriteTint: '#FEF7DC',
  favouriteBorder: '#EBC86A',
  favouriteText: '#7A5300',
  fabGrey: '#6B7280', // scroll-to-top floating button
  scrim: 'rgba(17,24,39,0.45)', // behind dialogs
  white: '#FFFFFF',
};

// Activity categories (timeline blocks, legend dots, activity dropdown).
// Map activity types onto these in app/utility/activityCategory.js.
export const categoryColors = {
  physio: {
    label: 'Physio & exercise',
    legend: 'Physio',
    fill: '#E3EDFB',
    text: '#1E3A8A',
    dot: '#8DB3EE',
  },
  respiratory: {
    label: 'Respiratory',
    legend: 'Respiratory',
    fill: '#D9F1EE',
    text: '#0F5C57',
    dot: '#6CC7BD',
  },
  vitals: {
    label: 'Vitals',
    legend: 'Vitals',
    fill: '#FDE5DD',
    text: '#9A3412',
    dot: '#F2A48C',
  },
  leisure: {
    label: 'Leisure',
    legend: 'Leisure',
    fill: '#FCF1D2',
    text: '#7A5300',
    dot: '#EBC86A',
  },
  other: {
    label: 'Other',
    legend: 'Other',
    fill: '#F4F5F7',
    text: '#4B5563',
    dot: '#C9CED6',
    dashed: '#C9CED6', // 1.5px dashed border
  },
};

// Patient profile sections
// Patient profile identity card background (mint card, circle, plus,
// heartbeat line and heart).
export const profileHero = {
  fill: '#E3F3EF',
  circle: '#CFEDE5',
  plus: '#86CBC1',
  line: 'rgba(255,255,255,0.75)',
  heart: 'rgba(255,255,255,0.85)',
};

export const sectionColors = {
  clinical: {
    card: '#EAF7F3',
    button: '#C2EAE3',
    edge: '#94D6CB',
    text: '#0F5C57',
  },
  dailyCare: {
    card: '#EEF4FC',
    button: '#D3E3FB',
    edge: '#A9C7F3',
    text: '#1E3A8A',
  },
  personal: {
    card: '#FCF5E6',
    button: '#F9E3B6',
    edge: '#EBC77F',
    text: '#7A5300',
  },
};

// Daily highlight type colours (screen 08)
export const highlightTypeColors = {
  all: { bg: '#E6F4F2', fg: '#0F5C57' },
  prescription: { bg: '#E3EDFB', fg: '#1E3A8A' },
  medication: { bg: '#D9F1EE', fg: '#0F5C57' },
  allergy: { bg: '#FDE5DD', fg: '#B42318' },
  exclusion: { bg: '#EFE7FD', fg: '#6D28D9' },
  vital: { bg: '#FEE4E2', fg: '#DC2626' },
  problem: { bg: '#FEF3C7', fg: '#B45309' },
  records: { bg: '#F4F5F7', fg: '#374151' },
};

// Initials avatar colours (pastel fill + strong text), picked by name hash.
export const avatarColors = [
  { bg: '#E0E7FF', text: '#3730A3' },
  { bg: '#FCE7F3', text: '#9D174D' },
  { bg: '#DCFCE7', text: '#166534' },
  { bg: '#FEF3C7', text: '#92400E' },
  { bg: '#E0F2FE', text: '#075985' },
  { bg: '#EDE9FE', text: '#5B21B6' },
  { bg: '#FFE4E6', text: '#9F1239' },
];

export const avatarColorFor = (name = '') => {
  let hash = 0;
  const s = String(name);
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) | 0;
  }
  return avatarColors[Math.abs(hash) % avatarColors.length];
};

export const initialsFor = (name = '') =>
  String(name || '')
    .trim()
    .slice(0, 2)
    .toUpperCase();

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold', // only the PEAR word on Login
};

// Corner radii (CLAUDE.md "Shape and spacing")
export const radius = {
  chip: 999,
  pill: 999,
  input: 14,
  button: 12,
  block: 12, // timeline blocks
  tile: 16,
  card: 20,
  dialog: 22,
  formCard: 28, // login / reset / edit cards
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };
export const screenPadding = 24;

export const type = {
  appBar: { fontFamily: fonts.medium, fontSize: 19, lineHeight: 24 },
  display: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32 },
  heading: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28 },
  cardHeading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20 },
  bodySemibold: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  smallSemibold: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  overline: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  button: {
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.6,
  },
};

export const shadow = {
  // 0 12 32 rgba(15,60,56,0.08) + 1px border
  card: {
    shadowColor: '#0F3C38',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 12 },
    elevation: 3,
  },
  // 0 24 60 rgba(15,60,56,0.18), no border
  strong: {
    shadowColor: '#0F3C38',
    shadowOpacity: 0.18,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 24 },
    elevation: 10,
  },
  dialog: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 16,
  },
  segment: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  floating: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
};

// Thin divider lines: 1 unit, but never less than one physical pixel (on
// low-density screens a 1-unit line can round away to nothing).
export const lineWidth = Math.max(1, StyleSheet.hairlineWidth);

export const layout = {
  topBarHeight: 64,
  bottomBarHeight: 78,
  inputHeight: 52,
  buttonHeight: 52,
  touchTarget: 44,
  configSidebarWidth: 260,
  profileSidebarWidth: 360,
  formCardMaxWidth: 825,
  fabSmall: 46,
  fabLarge: 56,
};

const theme = {
  palette,
  categoryColors,
  sectionColors,
  highlightTypeColors,
  avatarColors,
  fonts,
  radius,
  spacing,
  screenPadding,
  type,
  shadow,
  layout,
};

export default theme;
