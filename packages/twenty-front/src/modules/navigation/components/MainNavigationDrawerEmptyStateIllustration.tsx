import { useId } from 'react';
import { useTheme } from 'twenty-ui/theme';

import { MainNavigationDrawerEmptyStateIllustrationEmptySlots } from '@/navigation/components/MainNavigationDrawerEmptyStateIllustrationEmptySlots';
import { MainNavigationDrawerEmptyStateIllustrationPadlock } from '@/navigation/components/MainNavigationDrawerEmptyStateIllustrationPadlock';
import { MainNavigationDrawerEmptyStateIllustrationPlusDisc } from '@/navigation/components/MainNavigationDrawerEmptyStateIllustrationPlusDisc';
import { MainNavigationDrawerEmptyStateIllustrationSticker } from '@/navigation/components/MainNavigationDrawerEmptyStateIllustrationSticker';
import { MAIN_NAVIGATION_DRAWER_EMPTY_STATE_ILLUSTRATION_TOP_FACE_TRANSFORM } from '@/navigation/constants/MainNavigationDrawerEmptyStateIllustrationTopFaceTransform';

type MainNavigationDrawerEmptyStateIllustrationProps = {
  isLocked: boolean;
};

const OUTLINE_WIDTH = 1.4;

const SLAB_TOP_FACE_PATH = 'M0 0 L25.98 15 L-17.32 40 L-43.3 25 Z';
const SLAB_LEFT_FACE_PATH = 'M-43.3 25 L-17.32 40 V46 L-43.3 31 Z';
const SLAB_RIGHT_FACE_PATH = 'M-17.32 40 L25.98 15 V21 L-17.32 46 Z';

const LOCKED_VIEW_BOX = '-60.06 -21.4 102.8 84.1';
const UNLOCKED_VIEW_BOX = '-50.9 -21.4 102.8 84.1';

export const MainNavigationDrawerEmptyStateIllustration = ({
  isLocked,
}: MainNavigationDrawerEmptyStateIllustrationProps) => {
  const theme = useTheme();
  const dotsPatternId = `sidebar-empty-dots-${useId().replace(/:/g, '')}`;

  const ink = theme.font.color.secondary;
  const paper = theme.background.primary;
  const tint = theme.border.color.strong;
  const dots = `url(#${dotsPatternId})`;

  return (
    <svg
      width="88"
      height="72"
      viewBox={isLocked ? LOCKED_VIEW_BOX : UNLOCKED_VIEW_BOX}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={dotsPatternId}
          width="1.8"
          height="1.8"
          patternUnits="userSpaceOnUse"
        >
          <rect width="1.8" height="1.8" fill={tint} />
          <circle cx="0.45" cy="0.45" r="0.34" fill={ink} />
          <circle cx="1.35" cy="1.35" r="0.34" fill={ink} />
        </pattern>
      </defs>
      <MainNavigationDrawerEmptyStateIllustrationSticker
        hasPlusDisc={!isLocked}
        outlineColor={ink}
        fillColor={theme.background.secondary}
      />
      <g stroke={ink} strokeWidth={OUTLINE_WIDTH} strokeLinejoin="round">
        <path d={SLAB_LEFT_FACE_PATH} fill={dots} />
        <path d={SLAB_RIGHT_FACE_PATH} fill={dots} />
        <path d={SLAB_TOP_FACE_PATH} fill={tint} />
        <g
          transform={
            MAIN_NAVIGATION_DRAWER_EMPTY_STATE_ILLUSTRATION_TOP_FACE_TRANSFORM
          }
        >
          <rect
            x="3.5"
            y="3.5"
            width="5.5"
            height="5.5"
            rx="1.2"
            fill={paper}
            stroke="none"
          />
          <rect
            x="11.5"
            y="4.6"
            width="11"
            height="3.2"
            rx="1.6"
            fill={paper}
            stroke="none"
          />
          {isLocked ? (
            <MainNavigationDrawerEmptyStateIllustrationPadlock
              inkColor={ink}
              fillColor={paper}
            />
          ) : (
            <MainNavigationDrawerEmptyStateIllustrationEmptySlots
              fillColor={paper}
            />
          )}
        </g>
        {!isLocked && (
          <MainNavigationDrawerEmptyStateIllustrationPlusDisc
            topColor={tint}
            rimFill={dots}
            plusColor={paper}
          />
        )}
      </g>
    </svg>
  );
};
