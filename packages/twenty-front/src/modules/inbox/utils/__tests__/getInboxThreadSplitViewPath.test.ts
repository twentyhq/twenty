import { parsePath } from 'react-router-dom';

import { createWorkspaceRouteObjects } from '@/app/routing/utils/createWorkspaceRouteObjects';
import { getInboxThreadSplitViewPath } from '@/inbox/utils/getInboxThreadSplitViewPath';
import { type PanePosition } from '@/pane-page/types/PanePosition';

const routeObjects = createWorkspaceRouteObjects({});
const NEW_INBOX_THREAD_PATH = '/inbox/new';
const INBOX_THREAD_PATH = '/object/inboxThread/thread-id';

const getSplitViewPath = ({
  from,
  focusedPanePosition = 'first',
  inboxThreadPath = NEW_INBOX_THREAD_PATH,
}: {
  from: string;
  focusedPanePosition?: PanePosition;
  inboxThreadPath?: string;
}) =>
  getInboxThreadSplitViewPath({
    routeObjects,
    location: { pathname: '/', search: '', hash: '', ...parsePath(from) },
    focusedPanePosition,
    inboxThreadPath,
  });

describe('getInboxThreadSplitViewPath', () => {
  it('opens the thread next to a single page', () => {
    expect(
      getSplitViewPath({ from: '/objects/inboxThreads?viewId=view-id' }),
    ).toBe('/objects/inboxThreads/split/inbox/new?viewId=view-id');
  });

  it('keeps the inbox list when the focused thread is replaced', () => {
    expect(
      getSplitViewPath({
        from: '/objects/inboxThreads/split/object/inboxThread/other-thread-id',
        focusedPanePosition: 'second',
        inboxThreadPath: INBOX_THREAD_PATH,
      }),
    ).toBe('/objects/inboxThreads/split/object/inboxThread/thread-id');
  });

  it('keeps the focused record of the second pane', () => {
    expect(
      getSplitViewPath({
        from: '/objects/companies/split/object/company/acme',
        focusedPanePosition: 'second',
      }),
    ).toBe('/object/company/acme/split/inbox/new');
  });

  it('keeps the first pane when it is focused', () => {
    expect(
      getSplitViewPath({
        from: '/objects/companies/split/object/company/acme',
      }),
    ).toBe('/objects/companies/split/inbox/new');
  });

  it.each([
    { name: 'a page that cannot be split', from: '/settings/profile' },
    { name: 'the thread itself', from: NEW_INBOX_THREAD_PATH },
  ])('does not split $name', ({ from }) => {
    expect(getSplitViewPath({ from })).toBeNull();
  });
});
