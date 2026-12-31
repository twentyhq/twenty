import { isString } from '@sniptt/guards';
import { type useStore } from 'jotai';
import { parsePath, type To } from 'react-router-dom';

import { pendingSecondPaneFocusPathnameState } from '@/pane-page/states/pendingSecondPaneFocusPathnameState';

export const setPendingSecondPaneFocus = ({
  store,
  to,
}: {
  store: ReturnType<typeof useStore>;
  to: To;
}) =>
  store.set(
    pendingSecondPaneFocusPathnameState.atom,
    (isString(to) ? parsePath(to) : to).pathname ?? null,
  );
