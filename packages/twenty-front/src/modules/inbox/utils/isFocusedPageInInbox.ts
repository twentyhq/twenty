import { type useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { activeInboxViewSelector } from '@/inbox/states/selectors/activeInboxViewSelector';
import { isInboxThreadPagePathname } from '@/inbox/utils/isInboxThreadPagePathname';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';

export const isFocusedPageInInbox = (store: ReturnType<typeof useStore>) =>
  isDefined(store.get(activeInboxViewSelector.atom)) ||
  isInboxThreadPagePathname(
    getPaneLocation({
      location: window.location,
      panePosition: store.get(focusedPanePositionState.atom),
    }).pathname,
  );
