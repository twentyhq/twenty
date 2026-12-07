type MainNavigationDrawerEmptyStateIllustrationStickerProps = {
  hasPlusDisc: boolean;
  outlineColor: string;
  fillColor: string;
};

const STICKER_OUTLINE_WIDTH = 1;
const STICKER_OFFSET = 6.5;
const STICKER_FILL_STROKE_WIDTH = STICKER_OFFSET * 2;
const STICKER_OUTLINE_STROKE_WIDTH =
  STICKER_FILL_STROKE_WIDTH + STICKER_OUTLINE_WIDTH * 2;

const SLAB_SILHOUETTE_PATH = 'M0 0 L25.98 15 V21 L-17.32 46 L-43.3 31 V25 Z';
const PLUS_DISC_SILHOUETTE_PATH =
  'M12 6.9 Q20 9 23.5 -0.5 L25 7 L23 13.3 Z M40 9.5 Q31 14 25.98 21 V15 L29 9 Z M22.7 1.5 a10.8 6.2 0 0 1 21.6 0 v3.2 a10.8 6.2 0 0 1 -21.6 0 Z';

export const MainNavigationDrawerEmptyStateIllustrationSticker = ({
  hasPlusDisc,
  outlineColor,
  fillColor,
}: MainNavigationDrawerEmptyStateIllustrationStickerProps) => {
  const layers = [
    { color: outlineColor, strokeWidth: STICKER_OUTLINE_STROKE_WIDTH },
    { color: fillColor, strokeWidth: STICKER_FILL_STROKE_WIDTH },
  ];

  return (
    <>
      {layers.map(({ color, strokeWidth }) => (
        <g
          key={strokeWidth}
          fill={color}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        >
          <path d={SLAB_SILHOUETTE_PATH} />
          {hasPlusDisc && <path d={PLUS_DISC_SILHOUETTE_PATH} />}
        </g>
      ))}
    </>
  );
};
