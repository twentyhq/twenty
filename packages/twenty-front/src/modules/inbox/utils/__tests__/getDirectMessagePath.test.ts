import { resolvePath } from 'react-router-dom';
import { AppPath, OpenRecordIn } from 'twenty-shared/types';

import { getDirectMessagePath } from '@/inbox/utils/getDirectMessagePath';

const draft = {
  recordPath: '/object/inboxThread/new',
  openRecordIn: OpenRecordIn.SPLIT_VIEW,
  location: resolvePath('/objects/inboxThreads?viewId=open'),
  routeObjects: [
    { path: AppPath.RecordIndexPage },
    { path: AppPath.RecordShowPage },
  ],
};

describe('getDirectMessagePath', () => {
  it('keeps the filtered Inbox beside a draft in split view', () => {
    expect(getDirectMessagePath(draft)).toBe(
      '/objects/inboxThreads/split/object/inboxThread/new?viewId=open',
    );
  });

  it('keeps one composer when switching teammates from a full-page draft', () => {
    expect(
      getDirectMessagePath({
        ...draft,
        location: resolvePath(draft.recordPath),
      }),
    ).toBe(draft.recordPath);
  });

  it('opens the draft on its own when the current page cannot split', () => {
    expect(
      getDirectMessagePath({ ...draft, location: resolvePath('/inbox') }),
    ).toBe(draft.recordPath);
  });

  it('respects the full-page preference even when the Inbox can split', () => {
    expect(
      getDirectMessagePath({
        ...draft,
        openRecordIn: OpenRecordIn.RECORD_PAGE,
      }),
    ).toBe(draft.recordPath);
  });
});
