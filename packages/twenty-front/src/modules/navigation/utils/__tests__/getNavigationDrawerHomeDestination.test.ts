import { getNavigationDrawerHomeDestination } from '@/navigation/utils/getNavigationDrawerHomeDestination';

const defaultHomePagePath = '/objects/companies';
const INBOX_RECORD_ROUTE_OBJECT_NAMES = {
  nameSingular: 'inboxThread',
  namePlural: 'inboxThreads',
};

describe('getNavigationDrawerHomeDestination', () => {
  it('returns the memorized url when it points at the app', () => {
    expect(
      getNavigationDrawerHomeDestination({
        memorizedUrl: '/objects/people?viewId=42',
        defaultHomePagePath,
        inboxRecordRouteObjectNames: null,
      }),
    ).toBe('/objects/people?viewId=42');
  });

  it('falls back to the default home page when the memorized url is settings', () => {
    expect(
      getNavigationDrawerHomeDestination({
        memorizedUrl: '/settings/profile',
        defaultHomePagePath,
        inboxRecordRouteObjectNames: null,
      }),
    ).toBe(defaultHomePagePath);
  });

  it.each(['/chat/20202020-0687-4c41-b707-ed1bfca972a7', '/inbox'])(
    'falls back to the default home page when the memorized url is the AI page %s',
    (memorizedUrl) => {
      expect(
        getNavigationDrawerHomeDestination({
          memorizedUrl,
          defaultHomePagePath,
          inboxRecordRouteObjectNames: null,
        }),
      ).toBe(defaultHomePagePath);
    },
  );

  it.each([
    '/objects/inboxThreads?viewId=42',
    '/object/inboxThread/20202020-0687-4c41-b707-ed1bfca972a7',
  ])(
    'falls back to the default home page when the memorized url is the inbox thread route %s',
    (memorizedUrl) => {
      expect(
        getNavigationDrawerHomeDestination({
          memorizedUrl,
          defaultHomePagePath,
          inboxRecordRouteObjectNames: INBOX_RECORD_ROUTE_OBJECT_NAMES,
        }),
      ).toBe(defaultHomePagePath);
    },
  );

  it.each([null, undefined, ''])(
    'falls back to the default home page when the memorized url is %p',
    (memorizedUrl) => {
      expect(
        getNavigationDrawerHomeDestination({
          memorizedUrl,
          defaultHomePagePath,
          inboxRecordRouteObjectNames: null,
        }),
      ).toBe(defaultHomePagePath);
    },
  );
});
