import { isDefined } from 'twenty-shared/utils';

import { subscribeToComposeDraft } from './composeDraftStore';
import { getComposeMessageItem } from './getComposeMessageItem';
import { subscribeToItemChanged } from './subscribeToItemChanged';

export const subscribeToOpenEmail = (listener: () => void) =>
  isDefined(getComposeMessageItem())
    ? subscribeToComposeDraft(listener)
    : subscribeToItemChanged(listener);
