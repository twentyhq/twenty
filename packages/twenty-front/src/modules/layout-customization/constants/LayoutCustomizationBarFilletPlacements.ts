import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { type LayoutCustomizationBarFilletSide } from '@/layout-customization/types/LayoutCustomizationBarFilletSide';

type LayoutCustomizationBarFilletPlacement = {
  position: Partial<Record<'top' | 'right' | 'bottom' | 'left', string>>;
  center: string;
};

export const LAYOUT_CUSTOMIZATION_BAR_FILLET_PLACEMENTS: Record<
  LayoutCustomizationBarEdge,
  Record<
    LayoutCustomizationBarFilletSide,
    LayoutCustomizationBarFilletPlacement
  >
> = {
  top: {
    start: {
      position: {
        top: '0',
        left: 'calc(-1 * var(--layout-customization-fillet))',
      },
      center: '0 100%',
    },
    end: {
      position: {
        top: '0',
        right: 'calc(-1 * var(--layout-customization-fillet))',
      },
      center: '100% 100%',
    },
  },
  bottom: {
    start: {
      position: {
        bottom: '0',
        left: 'calc(-1 * var(--layout-customization-fillet))',
      },
      center: '0 0',
    },
    end: {
      position: {
        bottom: '0',
        right: 'calc(-1 * var(--layout-customization-fillet))',
      },
      center: '100% 0',
    },
  },
  left: {
    start: {
      position: {
        left: '0',
        top: 'calc(-1 * var(--layout-customization-fillet))',
      },
      center: '100% 0',
    },
    end: {
      position: {
        left: '0',
        bottom: 'calc(-1 * var(--layout-customization-fillet))',
      },
      center: '100% 100%',
    },
  },
  right: {
    start: {
      position: {
        right: '0',
        top: 'calc(-1 * var(--layout-customization-fillet))',
      },
      center: '0 0',
    },
    end: {
      position: {
        right: '0',
        bottom: 'calc(-1 * var(--layout-customization-fillet))',
      },
      center: '0 100%',
    },
  },
};
