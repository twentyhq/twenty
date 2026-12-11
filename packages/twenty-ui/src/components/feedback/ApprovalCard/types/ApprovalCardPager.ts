// Built apps provide this shape through the shared pager context, so only add optional fields.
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
