import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { type PanePagePointers } from '@/pane-page/types/PanePagePointers';

export const PANE_PAGE_POINTER_NAME_BY_CONTEXT_STORE_INSTANCE_ID = new Map<
  string,
  keyof PanePagePointers
>([
  [MAIN_CONTEXT_STORE_INSTANCE_ID, 'main'],
  ['first-pane-context-store', 'first'],
  ['second-pane-context-store', 'second'],
]);
