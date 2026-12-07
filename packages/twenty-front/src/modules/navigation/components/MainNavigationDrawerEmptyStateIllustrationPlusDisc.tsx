import { MAIN_NAVIGATION_DRAWER_EMPTY_STATE_ILLUSTRATION_TOP_FACE_TRANSFORM } from '@/navigation/constants/MainNavigationDrawerEmptyStateIllustrationTopFaceTransform';

type MainNavigationDrawerEmptyStateIllustrationPlusDiscProps = {
  topColor: string;
  rimFill: string;
  plusColor: string;
};

const PLUS_DISC_RIM_PATH = 'M22.7 1.5 v3.2 a10.8 6.2 0 0 0 21.6 0 v-3.2 Z';
const PLUS_TRANSFORM = `translate(33.5 1.5) ${MAIN_NAVIGATION_DRAWER_EMPTY_STATE_ILLUSTRATION_TOP_FACE_TRANSFORM}`;
const PLUS_PATH = 'M-3.6 0 H3.6 M0 -3.6 V3.6';

export const MainNavigationDrawerEmptyStateIllustrationPlusDisc = ({
  topColor,
  rimFill,
  plusColor,
}: MainNavigationDrawerEmptyStateIllustrationPlusDiscProps) => (
  <>
    <path d={PLUS_DISC_RIM_PATH} fill={rimFill} />
    <ellipse cx="33.5" cy="1.5" rx="10.8" ry="6.2" fill={topColor} />
    <g transform={PLUS_TRANSFORM} fill="none" strokeLinecap="round">
      <path d={PLUS_PATH} strokeWidth="4" />
      <path d={PLUS_PATH} stroke={plusColor} strokeWidth="2.2" />
    </g>
  </>
);
