import { SidePanelPages } from 'twenty-shared/types';
import { IconSettings } from 'twenty-ui/icon';

import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';
import { getSidePanelHistoryChangeForNavigation } from '@/side-panel/utils/getSidePanelHistoryChangeForNavigation';

it.each([
  [
    '/object/company/b/split/objects/people',
    { type: 'keep', removedPageIds: ['previous-editor'] },
  ],
  ['/object/company/b/split/objects/companies', { type: 'close' }],
] as const)(
  'reconciles an editor targeting pane two at %s',
  (pathname, expected) => {
    const editor: SidePanelNavigationStackItem = {
      page: SidePanelPages.CommandMenuEdit,
      pageTitle: 'Edit actions',
      pageIcon: IconSettings,
      pageId: 'actions',
      commandMenuEditPane: 'second',
    };
    const change = getSidePanelHistoryChangeForNavigation({
      stack: [
        { ...editor, pageId: 'previous-editor', commandMenuEditPane: 'first' },
        editor,
      ],
      previousPathname: '/object/company/a/split/objects/people',
      pathname,
    });

    expect(change).toEqual(expected);
  },
);
