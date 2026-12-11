export type ApprovalCardPager = {
  index: number;
  count: number;
  onIndexChange: (index: number) => void;
  positionText: string;
  previousLabel: string;
  nextLabel: string;
  disabled?: boolean;
  'aria-label'?: string;
  tooltip?: string;
};
