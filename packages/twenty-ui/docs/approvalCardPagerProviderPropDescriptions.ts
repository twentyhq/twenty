import { type ApprovalCardPagerProviderProps } from '../src/components/feedback/ApprovalCard/types/ApprovalCardPagerProviderProps';

export const APPROVAL_CARD_PAGER_PROVIDER_PROP_DESCRIPTIONS = {
  pager:
    'Position and navigation of the request shown, drawn as a CountPager before the actions of the outermost ApprovalCard inside. A card nested in the content of another card draws none. Only `index`, `count` and `onIndexChange` are required. `positionText`, `previousLabel`, `nextLabel` and the `aria-label` naming the group default to English text, so a caller that translates passes its own. `tooltip` is optional text shown when hovering the pager. Pass null for no pager.',
  children: 'Content whose outermost ApprovalCard shows the pager.',
} satisfies Partial<Record<keyof ApprovalCardPagerProviderProps, string>>;
