import { type ApprovalCardPagerProviderProps } from '../src/components/feedback/ApprovalCard/types/ApprovalCardPagerProviderProps';

export const APPROVAL_CARD_PAGER_PROVIDER_PROP_DESCRIPTIONS = {
  pager:
    'Position and navigation of the request shown, drawn as a CountPager before the actions of every ApprovalCard inside. The caller formats `positionText` and supplies `previousLabel`, `nextLabel` and the `aria-label` naming the group. `tooltip` is optional text shown when hovering the pager. Pass null for no pager.',
  children: 'Content whose ApprovalCard instances show the pager.',
} satisfies Partial<Record<keyof ApprovalCardPagerProviderProps, string>>;
