import { resolvePath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { getInboxViewPath } from '@/inbox/utils/getInboxViewPath';

const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];
const inboxView = {
  routeObjects,
  objectNamePlural: 'inboxThreads',
  viewId: 'personal-open',
};
const threadId = '20202020-0000-4000-8000-000000000001';

describe('getInboxViewPath', () => {
  it('opens the saved view alone when no conversation is selected', () => {
    expect(getInboxViewPath(inboxView)).toBe(
      '/objects/inboxThreads?viewId=personal-open',
    );
  });

  it('opens a direct message beside the saved list and on its own on mobile', () => {
    const location = resolvePath(getInboxViewPath({ ...inboxView, threadId }));

    expect(
      resolvePaneRoutes({ routeObjects, location, canDisplaySplitView: true }),
    ).toMatchObject({
      type: 'split',
      first: {
        location: resolvePath('/objects/inboxThreads?viewId=personal-open'),
      },
      second: { location: resolvePath(`/object/inboxThread/${threadId}`) },
    });
    expect(
      resolvePaneRoutes({ routeObjects, location, canDisplaySplitView: false }),
    ).toEqual({ type: 'redirect', to: `/object/inboxThread/${threadId}` });
  });
});
