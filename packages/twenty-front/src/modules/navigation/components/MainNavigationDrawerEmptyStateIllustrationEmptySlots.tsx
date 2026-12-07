type MainNavigationDrawerEmptyStateIllustrationEmptySlotsProps = {
  fillColor: string;
};

const EMPTY_SLOT_Y_POSITIONS = [14, 31];

export const MainNavigationDrawerEmptyStateIllustrationEmptySlots = ({
  fillColor,
}: MainNavigationDrawerEmptyStateIllustrationEmptySlotsProps) => (
  <>
    {EMPTY_SLOT_Y_POSITIONS.map((y) => (
      <rect
        key={y}
        x="4"
        y={y}
        width="22"
        height="13"
        rx="2.5"
        fill={fillColor}
        fillOpacity="0.45"
        strokeWidth="1"
        strokeDasharray="2.4 2"
      />
    ))}
  </>
);
