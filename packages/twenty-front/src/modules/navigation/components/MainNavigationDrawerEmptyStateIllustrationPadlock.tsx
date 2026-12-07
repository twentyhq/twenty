type MainNavigationDrawerEmptyStateIllustrationPadlockProps = {
  inkColor: string;
  fillColor: string;
};

const PADLOCK_TRANSFORM = 'translate(0 10.5)';
const PADLOCK_SHACKLE_PATH = 'M10.5 19 V14 a4.5 4.5 0 0 1 9 0 V19';

export const MainNavigationDrawerEmptyStateIllustrationPadlock = ({
  inkColor,
  fillColor,
}: MainNavigationDrawerEmptyStateIllustrationPadlockProps) => (
  <g transform={PADLOCK_TRANSFORM} strokeWidth="1.2">
    <path d={PADLOCK_SHACKLE_PATH} fill="none" strokeWidth="4.2" />
    <path
      d={PADLOCK_SHACKLE_PATH}
      fill="none"
      stroke={fillColor}
      strokeWidth="1.8"
    />
    <rect x="7" y="19" width="16" height="12" rx="2" fill={fillColor} />
    <circle cx="15" cy="23.3" r="1.7" fill={inkColor} stroke="none" />
    <rect
      x="14.3"
      y="23.3"
      width="1.4"
      height="3.8"
      fill={inkColor}
      stroke="none"
    />
  </g>
);
