import { COLOR_TOKENS } from './color';
import { GRAY_SCALE_TOKENS } from './grayScale';
import { token } from './token';
export const BACKGROUND_TOKENS = {
  primary: GRAY_SCALE_TOKENS.gray1,
  secondary: GRAY_SCALE_TOKENS.gray2,
  tertiary: GRAY_SCALE_TOKENS.gray4,
  quaternary: GRAY_SCALE_TOKENS.gray5,
  invertedPrimary: GRAY_SCALE_TOKENS.gray12,
  invertedSecondary: GRAY_SCALE_TOKENS.gray11,
  danger: COLOR_TOKENS.red3,
  dangerSolid: token(COLOR_TOKENS.red11.light),
  transparent: {
    primary: token({
      light: 'color(display-p3 1 1 1 / 0.5)',
      dark: 'color(display-p3 0 0 0 / 0.5)',
    }),
    secondary: token({
      light: 'color(display-p3 1 1 1 / 0.4)',
      dark: 'color(display-p3 0 0 0 / 0.4)',
    }),
    strong: COLOR_TOKENS.transparent.gray7,
    medium: COLOR_TOKENS.transparent.gray5,
    light: COLOR_TOKENS.transparent.gray2,
    lighter: COLOR_TOKENS.transparent.gray1,
    danger: COLOR_TOKENS.transparent.red3,
    blue: token({ light: '#0047f112', dark: '#3566ff57' }),
    orange: token({ light: '#ff9c0029', dark: '#ff590039' }),
    success: token({ light: '#00a43319', dark: '#11ff992d' }),
  },
  overlayPrimary: token({
    light: 'color(display-p3 0 0 0 / 0.722)',
    dark: '#000000b8',
  }),
  overlaySecondary: token({
    light: 'color(display-p3 0 0 0 / 0.361)',
    dark: '#0000005c',
  }),
  overlayTertiary: token({
    light: 'color(display-p3 0 0 0 / 0.071)',
    dark: '#0000005c',
  }),
  radialGradient: token({
    light:
      'radial-gradient(50% 62.62% at 50% 0%, color(display-p3 0.6 0.6 0.6) 0%, color(display-p3 0.514 0.514 0.514) 100%)',
    dark: 'radial-gradient(50% 62.62% at 50% 0%, color(display-p3 0.506 0.506 0.506) 0%, color(display-p3 0.482 0.482 0.482) 100%)',
  }),
  radialGradientHover: token({
    light:
      'radial-gradient(76.32% 95.59% at 50% 0%, color(display-p3 0.514 0.514 0.514) 0%, color(display-p3 0.4 0.4 0.4) 100%)',
    dark: 'radial-gradient(76.32% 95.59% at 50% 0%, color(display-p3 0.482 0.482 0.482) 0%, color(display-p3 0.702 0.702 0.702) 100%)',
  }),
  primaryInverted: GRAY_SCALE_TOKENS.gray12,
  primaryInvertedHover: GRAY_SCALE_TOKENS.gray11,
};
