import { AppPath } from 'twenty-shared/types';

import { resolvePaneRoutes } from '@/app/routing/split-view/utils/resolvePaneRoutes';
import { createWorkspaceRouteObjects } from '@/app/routing/utils/createWorkspaceRouteObjects';

const routeObjects = createWorkspaceRouteObjects({});

const resolvePath = ({
  path,
  canDisplaySplitView = true,
}: {
  path: string;
  canDisplaySplitView?: boolean;
}) => {
  const { pathname, search, hash } = new URL(path, 'https://example.com');

  return resolvePaneRoutes({
    routeObjects,
    location: { pathname, search, hash },
    canDisplaySplitView,
  });
};

describe('resolvePaneRoutes', () => {
  it('resolves a URL without a split to a single page on its own location', () => {
    const location = {
      pathname: '/objects/companies',
      search: '?viewId=customers',
      hash: '',
    };

    const paneRoutes = resolvePaneRoutes({
      routeObjects,
      location,
      canDisplaySplitView: false,
    });

    expect(paneRoutes).toEqual({
      type: 'single',
      first: {
        location,
        routePath: AppPath.RecordIndexPage,
        params: { objectNamePlural: 'companies' },
      },
    });
    expect(paneRoutes.type === 'single' && paneRoutes.first.location).toBe(
      location,
    );
  });

  it('resolves pages that cannot be split as single pages', () => {
    expect(resolvePath({ path: '/objects/workflows' })).toMatchObject({
      type: 'single',
      first: { routePath: '/objects/workflows', params: {} },
    });
    expect(resolvePath({ path: '/settings/profile' })).toMatchObject({
      type: 'single',
      first: { location: { pathname: '/settings/profile' } },
    });
  });

  it('resolves a split URL to two panes, each with its own location and params', () => {
    expect(
      resolvePath({
        path: '/objects/companies/split/object/company/acme?viewId=customers&split.query.tab=notes',
      }),
    ).toEqual({
      type: 'split',
      first: {
        location: {
          pathname: '/objects/companies',
          search: '?viewId=customers',
          hash: '',
        },
        routePath: AppPath.RecordIndexPage,
        params: { objectNamePlural: 'companies' },
      },
      second: {
        location: {
          pathname: '/object/company/acme',
          search: '?tab=notes',
          hash: '',
        },
        routePath: AppPath.RecordShowPage,
        params: { objectNameSingular: 'company', objectRecordId: 'acme' },
      },
    });
  });

  it('keeps new chat composition beside the selected Inbox list', () => {
    expect(
      resolvePath({
        path: '/objects/inboxThreads/split/inbox/new?viewId=assigned',
      }),
    ).toMatchObject({
      type: 'split',
      first: { location: { search: '?viewId=assigned' } },
      second: { routePath: AppPath.AiChatInbox, params: { threadId: 'new' } },
    });
  });

  it.each([
    {
      name: 'a legacy thread URL in place of the composer',
      path: '/objects/inboxThreads/split/inbox/11111111-1111-4111-8111-111111111111',
    },
    {
      name: 'an inbox composer beside an unrelated list',
      path: '/objects/people/split/inbox/new',
    },
    {
      name: 'a second page that is not a list or a record',
      path: '/objects/companies/split/settings/profile',
    },
    {
      name: 'a second page that the registry redirects',
      path: '/object/company/acme/split/objects/workflows',
    },
    {
      name: 'a first page that the registry redirects',
      path: '/objects/workflows/split/object/company/acme',
    },
    {
      name: 'no second page',
      path: '/objects/companies/split',
    },
    {
      name: 'no room and a second page that is not a list or a record',
      path: '/objects/companies/split/settings/profile',
      canDisplaySplitView: false,
    },
  ])(
    'redirects a split URL with $name to not found',
    ({ path, canDisplaySplitView }) => {
      expect(resolvePath({ path, canDisplaySplitView })).toEqual({
        type: 'redirect',
        to: AppPath.NotFound,
      });
    },
  );

  it('keeps the selected view when the composer becomes standalone', () => {
    expect(
      resolvePath({
        path: '/objects/inboxThreads/split/inbox/new?viewId=assigned&split.urlFragment=draft',
        canDisplaySplitView: false,
      }),
    ).toEqual({
      type: 'redirect',
      to: '/inbox/new?viewId=assigned#draft',
    });
  });

  it('carries the inbox view to the thread when the list pane no longer fits', () => {
    expect(
      resolvePath({
        path: '/objects/inboxThreads/split/object/inboxThread/thread-id?viewId=assigned&split.query.tab=details',
        canDisplaySplitView: false,
      }),
    ).toEqual({
      type: 'redirect',
      to: '/object/inboxThread/thread-id?tab=details&viewId=assigned',
    });
  });

  it.each([
    {
      name: 'a valid first page',
      path: '/objects/companies/split/object/company/acme?viewId=customers&split.query.tab=notes&split.urlFragment=activity',
    },
    {
      name: 'a first page that cannot be split',
      path: '/objects/workflows/split/object/company/acme?split.query.tab=notes&split.urlFragment=activity',
    },
  ])(
    'redirects a split URL with $name to its second page when there is no room',
    ({ path }) => {
      expect(resolvePath({ path, canDisplaySplitView: false })).toEqual({
        type: 'redirect',
        to: '/object/company/acme?tab=notes#activity',
      });
    },
  );
});
