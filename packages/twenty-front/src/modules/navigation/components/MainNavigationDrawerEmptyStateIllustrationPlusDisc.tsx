type MainNavigationDrawerEmptyStateIllustrationPlusDiscProps = {
  topColor: string;
  rimFill: string;
  plusColor: string;
};

export const MainNavigationDrawerEmptyStateIllustrationPlusDisc = ({
  topColor,
  rimFill,
  plusColor,
}: MainNavigationDrawerEmptyStateIllustrationPlusDiscProps) => (
  <>
    <path d="M22.7 1.5 v3.2 a10.8 6.2 0 0 0 21.6 0 v-3.2 Z" fill={rimFill} />
    <ellipse cx="33.5" cy="1.5" rx="10.8" ry="6.2" fill={topColor} />
    <g
      transform="translate(33.5 1.5) matrix(0.866 0.5 -0.866 0.5 0 0)"
      fill="none"
      strokeLinecap="round"
    >
      <path d="M-3.6 0 H3.6 M0 -3.6 V3.6" strokeWidth="4" />
      <path
        d="M-3.6 0 H3.6 M0 -3.6 V3.6"
        stroke={plusColor}
        strokeWidth="2.2"
      />
    </g>
  </>
);
