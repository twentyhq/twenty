import { useId } from 'react';
import { useTheme } from 'twenty-ui/theme';

type MainNavigationDrawerEmptyStateIllustrationProps = {
  isLocked: boolean;
};

const OUTLINE_WIDTH = 1.4;
const STICKER_STROKE_WIDTH = 13;
const EMPTY_SLOT_Y_POSITIONS = [14, 31];

export const MainNavigationDrawerEmptyStateIllustration = ({
  isLocked,
}: MainNavigationDrawerEmptyStateIllustrationProps) => {
  const theme = useTheme();
  const dotsPatternId = `sidebar-empty-dots-${useId().replace(/:/g, '')}`;

  const ink = theme.font.color.secondary;
  const paper = theme.background.primary;
  const tint = theme.border.color.strong;
  const dots = `url(#${dotsPatternId})`;

  const stickerLayers = [
    { color: ink, strokeWidth: STICKER_STROKE_WIDTH + 2 },
    { color: theme.background.secondary, strokeWidth: STICKER_STROKE_WIDTH },
  ];

  return (
    <svg
      width="88"
      height="72"
      viewBox={isLocked ? '-60.06 -21.4 102.8 84.1' : '-50.9 -21.4 102.8 84.1'}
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
      {stickerLayers.map(({ color, strokeWidth }) => (
        <g
          key={strokeWidth}
          fill={color}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        >
          <path d="M0 0 L25.98 15 V21 L-17.32 46 L-43.3 31 V25 Z" />
          {!isLocked && (
            <path d="M12 6.9 Q20 9 23.5 -0.5 L25 7 L23 13.3 Z M40 9.5 Q31 14 25.98 21 V15 L29 9 Z M22.7 1.5 a10.8 6.2 0 0 1 21.6 0 v3.2 a10.8 6.2 0 0 1 -21.6 0 Z" />
          )}
        </g>
      ))}
      <g stroke={ink} strokeWidth={OUTLINE_WIDTH} strokeLinejoin="round">
        <path d="M-43.3 25 L-17.32 40 V46 L-43.3 31 Z" fill={dots} />
        <path d="M-17.32 40 L25.98 15 V21 L-17.32 46 Z" fill={dots} />
        <path d="M0 0 L25.98 15 L-17.32 40 L-43.3 25 Z" fill={tint} />
        <g transform="matrix(0.866 0.5 -0.866 0.5 0 0)">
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
            <g transform="translate(0 10.5)" strokeWidth="1.2">
              <path
                d="M10.5 19 V14 a4.5 4.5 0 0 1 9 0 V19"
                fill="none"
                strokeWidth="4.2"
              />
              <path
                d="M10.5 19 V14 a4.5 4.5 0 0 1 9 0 V19"
                fill="none"
                stroke={paper}
                strokeWidth="1.8"
              />
              <rect x="7" y="19" width="16" height="12" rx="2" fill={paper} />
              <circle cx="15" cy="23.3" r="1.7" fill={ink} stroke="none" />
              <rect
                x="14.3"
                y="23.3"
                width="1.4"
                height="3.8"
                fill={ink}
                stroke="none"
              />
            </g>
          ) : (
            EMPTY_SLOT_Y_POSITIONS.map((y) => (
              <rect
                key={y}
                x="4"
                y={y}
                width="22"
                height="13"
                rx="2.5"
                fill={paper}
                fillOpacity="0.45"
                strokeWidth="1"
                strokeDasharray="2.4 2"
              />
            ))
          )}
        </g>
        {!isLocked && (
          <>
            <path
              d="M22.7 1.5 v3.2 a10.8 6.2 0 0 0 21.6 0 v-3.2 Z"
              fill={dots}
            />
            <ellipse cx="33.5" cy="1.5" rx="10.8" ry="6.2" fill={tint} />
            <g
              transform="translate(33.5 1.5) matrix(0.866 0.5 -0.866 0.5 0 0)"
              fill="none"
              strokeLinecap="round"
            >
              <path d="M-3.6 0 H3.6 M0 -3.6 V3.6" strokeWidth="4" />
              <path
                d="M-3.6 0 H3.6 M0 -3.6 V3.6"
                stroke={paper}
                strokeWidth="2.2"
              />
            </g>
          </>
        )}
      </g>
    </svg>
  );
};
