/**
 * Provisional tokens until the Product Designer's DESIGN.md lands (AIN-181).
 * Night palette: check-ins mostly happen in the evening, in low light.
 */
export const colors = {
  night: '#0E1330',
  dusk: '#1A2150',
  line: '#2E3873',
  /** Control boundaries (checkboxes): at least 3:1 on night and dusk. */
  control: '#6A76B8',
  starlight: '#FFF4DC',
  glow: '#FFC864',
  glowInk: '#2A1C00',
  mist: '#B9C0E8',
  rest: '#8FD3C6',
  danger: '#FF9A8A',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 36 } as const;

export const radius = { sm: 10, md: 16, pill: 999 } as const;

export const fonts = {
  display: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_400Regular_Italic',
} as const;

export const type = {
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: colors.starlight },
  heading: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: colors.starlight },
  body: { fontSize: 16, lineHeight: 22, color: colors.starlight },
  small: { fontSize: 14, lineHeight: 20, color: colors.mist },
} as const;

/** Minimum touch target (Android 48dp). */
export const TOUCH = 48;
