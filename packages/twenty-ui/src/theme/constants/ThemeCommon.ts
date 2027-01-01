// Generated from design-tokens by scripts/generateThemeTokens.ts.
// Do not edit manually. Regenerate with: npx nx generateTokens twenty-ui.
import { themeSpacing } from '../internal/themeSpacing';

export const THEME_COMMON = {
  control: {
    height: {
      xs: '20px',
      sm: '24px',
      md: '28px',
      lg: '32px',
    },
  },
  icon: {
    size: {
      sm: 14,
      md: 16,
      lg: 20,
      xl: 24,
    },
    stroke: {
      sm: 1.6,
      md: 2,
      lg: 2.5,
    },
  },
  modal: {
    size: {
      sm: {
        width: '300px',
      },
      compact: {
        width: '360px',
      },
      md: {
        width: '400px',
      },
      lg: {
        width: '53%',
      },
      xl: {
        width: '1200px',
        height: '800px',
      },
      fullscreen: {
        width: 'calc(100dvw / var(--t-zoom, 1))',
        height: 'calc(100dvh / var(--t-zoom, 1))',
      },
    },
  },
  heading: {
    display: {
      size: '24px',
      weight: 600,
      lineHeight: '26px',
    },
    title: {
      size: '20px',
      weight: 600,
      lineHeight: '24px',
    },
    page: {
      size: '16px',
      weight: 600,
      lineHeight: '20px',
    },
    section: {
      size: '13px',
      weight: 600,
      lineHeight: '16px',
    },
  },
  text: {
    body: {
      size: '13px',
      lineHeight: '16px',
      lineHeightParagraph: '20px',
      lineHeightReading: '24px',
    },
    description: {
      size: '12px',
      lineHeight: '16px',
    },
    caption: {
      size: '11px',
      lineHeight: '14px',
    },
    micro: {
      size: '8px',
      lineHeight: '10px',
    },
    lineHeight: {
      lg: 1.5,
      md: 1.1,
    },
    iconSizeMedium: 16,
    iconSizeSmall: 14,
    iconStrikeLight: 1.6,
    iconStrikeMedium: 2,
    iconStrikeBold: 2.5,
  },
  tooltip: {
    background: 'color(display-p3 0 0 0 / 0.72)',
    color: 'color(display-p3 1 1 1 / 1)',
    descriptionColor: 'color(display-p3 1 1 1 / 0.64)',
  },
  animation: {
    duration: {
      instant: 0.075,
      fast: 0.15,
      normal: 0.3,
      slow: 1.5,
    },
  },
  spacingMultiplicator: 4,
  spacing: themeSpacing,
  betweenSiblingsGap: '2px',
  table: {
    horizontalCellMargin: '8px',
    checkboxColumnWidth: '32px',
    horizontalCellPadding: '8px',
  },
  sidePanelWidth: '500px',
  clickableElementBackgroundTransition: 'background 0.1s ease',
  lastLayerZIndex: 2147483647,
  buttons: {
    height: {
      xs: '20px',
      sm: '24px',
      md: '32px',
    },
    secondaryTextColor: 'color(display-p3 0.63 0.69 1)',
  },
  input: {
    height: {
      xs: '20px',
      sm: '24px',
      md: '28px',
      lg: '32px',
    },
  },
};
