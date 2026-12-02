import { isDefined } from 'twenty-shared/utils';

import { COMPOSE_DRAFT_REFRESH_MS } from '../../constants/COMPOSE_DRAFT_REFRESH_MS';
import { type ComposeDraft } from '../../types/ComposeDraft';
import { getComposeMessageItem } from './getComposeMessageItem';
import { readComposeDraft } from './readComposeDraft';

let draftSnapshot: ComposeDraft | null = null;
let refreshIntervalId: number | null = null;
const listeners = new Set<() => void>();

const refreshDraft = async () => {
  const item = getComposeMessageItem();

  if (!isDefined(item)) {
    return;
  }

  const draft = await readComposeDraft(item).catch(() => null);

  if (
    !isDefined(draft) ||
    JSON.stringify(draft) === JSON.stringify(draftSnapshot)
  ) {
    return;
  }

  draftSnapshot = draft;
  listeners.forEach((listener) => listener());
};

export const getComposeDraftSnapshot = (): ComposeDraft | null => draftSnapshot;

// Outlook raises no event when a subject is typed, so the draft is read again on a timer
export const subscribeToComposeDraft = (listener: () => void) => {
  listeners.add(listener);

  if (!isDefined(refreshIntervalId)) {
    void refreshDraft();
    refreshIntervalId = window.setInterval(
      () => void refreshDraft(),
      COMPOSE_DRAFT_REFRESH_MS,
    );
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0 && isDefined(refreshIntervalId)) {
      window.clearInterval(refreshIntervalId);
      refreshIntervalId = null;
    }
  };
};
