import { SidePanelPages } from 'twenty-shared/types';
import { IconSettings } from 'twenty-ui/icon';

import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';
import { getSidePanelHistoryChangeForNavigation } from '@/side-panel/utils/getSidePanelHistoryChangeForNavigation';

const WIDGET_SETTINGS_PAGE: SidePanelNavigationStackItem = {
  page: SidePanelPages.PageLayoutWidgetSettings,
  pageTitle: 'Widget',
  pageIcon: IconSettings,
  pageId: 'widget-settings-page-id',
  pageLayoutSidePanelTarget: {
    pageLayoutId: 'company-page-layout-id',
    targetRecordIdentifier: {
      id: 'company-record-id',
      targetObjectNameSingular: 'company',
    },
  },
};

const RECORD_PAGE: SidePanelNavigationStackItem = {
  page: SidePanelPages.RoutedPage,
  pageTitle: 'Person',
  pageIcon: IconSettings,
  pageId: 'record-page-id',
  routedLocation: {
    pathname: '/object/person/person-record-id',
    search: '',
    hash: '',
    state: null,
    key: 'record-page',
  },
};

describe('getSidePanelHistoryChangeForNavigation', () => {
  const companyRecord = '/object/company/company-record-id';
  const people = '/objects/people';
  const actionEditor: SidePanelNavigationStackItem = {
    page: SidePanelPages.CommandMenuEdit,
    pageTitle: 'Edit actions',
    pageIcon: IconSettings,
    pageId: 'actions',
    commandMenuEditPane: 'second',
  };

  it.each([
    [companyRecord + '/split' + people, 'keep'],
    [people + '/split' + companyRecord, 'keep'],
    [people + '/split/object/company/another-company', 'close'],
  ])('follows the record being edited at %s', (pathname, type) => {
    expect(
      getSidePanelHistoryChangeForNavigation({
        previousPathname: companyRecord,
        pathname,
        stack: [WIDGET_SETTINGS_PAGE],
      }).type,
    ).toBe(type);
  });

  it.each([
    ['/object/company/b/split/objects/people', 'keep'],
    ['/object/company/b/split/objects/companies', 'close'],
  ])('follows the pane being edited at %s', (pathname, type) => {
    expect(
      getSidePanelHistoryChangeForNavigation({
        previousPathname: '/object/company/a/split/objects/people',
        pathname,
        stack: [actionEditor],
      }).type,
    ).toBe(type);
  });

  it('removes departed editors beneath a routed panel', () => {
    expect(
      getSidePanelHistoryChangeForNavigation({
        previousPathname: companyRecord,
        pathname: people,
        stack: [WIDGET_SETTINGS_PAGE, RECORD_PAGE],
      }),
    ).toEqual({ type: 'keep', removedPageIds: [WIDGET_SETTINGS_PAGE.pageId] });
  });
});
