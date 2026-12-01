import { isSidebarCustomizationAllowedOnPage } from '@/navigation/utils/isSidebarCustomizationAllowedOnPage';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';

const INBOX_RECORD_ROUTE_OBJECT_NAMES = {
  nameSingular: 'inboxThread',
  namePlural: 'inboxThreads',
};

describe('isSidebarCustomizationAllowedOnPage', () => {
  it.each([
    ['/inbox', true],
    ['/inbox/20202020-0000-4000-8000-000000000014', true],
    ['/chat/20202020-0000-4000-8000-000000000014', true],
    ['/settings/profile', false],
    ['/agents', false],
  ])(
    'allows customizing the sidebar on %s when layout customization is blocked there: %s',
    (pathname, expected) => {
      expect(
        isSidebarCustomizationAllowedOnPage({
          pathname,
          activeNavigationDrawerTab: NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
          isLayoutCustomizationAllowedOnCurrentPage: false,
          inboxRecordRouteObjectNames: null,
        }),
      ).toBe(expected);
    },
  );

  it.each([
    '/objects/inboxThreads',
    '/object/inboxThread/20202020-0000-4000-8000-000000000014',
  ])(
    'allows customizing the sidebar on the inbox thread route %s',
    (pathname) => {
      expect(
        isSidebarCustomizationAllowedOnPage({
          pathname,
          activeNavigationDrawerTab: NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
          isLayoutCustomizationAllowedOnCurrentPage: false,
          inboxRecordRouteObjectNames: INBOX_RECORD_ROUTE_OBJECT_NAMES,
        }),
      ).toBe(true);
    },
  );

  it('allows customizing the sidebar where layout customization is allowed', () => {
    expect(
      isSidebarCustomizationAllowedOnPage({
        pathname: '/objects/companies',
        activeNavigationDrawerTab: NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
        isLayoutCustomizationAllowedOnCurrentPage: true,
        inboxRecordRouteObjectNames: null,
      }),
    ).toBe(true);
  });

  it.each(['/inbox', '/objects/companies'])(
    'does not allow customizing the sidebar on %s while the drawer lists the chat history',
    (pathname) => {
      expect(
        isSidebarCustomizationAllowedOnPage({
          pathname,
          activeNavigationDrawerTab: NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY,
          isLayoutCustomizationAllowedOnCurrentPage: true,
          inboxRecordRouteObjectNames: null,
        }),
      ).toBe(false);
    },
  );
});
