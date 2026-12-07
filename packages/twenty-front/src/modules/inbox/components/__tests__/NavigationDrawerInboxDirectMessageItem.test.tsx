import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { type InboxAttentionLevel } from 'twenty-shared/ai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { NavigationDrawerInboxDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxDirectMessageItem';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { messages } from '~/locales/generated/en';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const DIRECT_MESSAGE: InboxDirectMessageSidebarItem = {
  threadId: 'direct-message-thread',
  peer: {
    workspaceMemberId: 'peer-member',
    name: 'Ada Lovelace',
    avatarUrl: null,
  },
  isUnread: false,
};

const renderDirectMessage = (attentionLevel: InboxAttentionLevel) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <MemoryRouter initialEntries={['/inbox']}>
          <NavigationDrawerInboxDirectMessageItem
            directMessage={DIRECT_MESSAGE}
            attentionLevel={attentionLevel}
            isActive={false}
            onSelect={jest.fn()}
          />
        </MemoryRouter>
      </I18nProvider>
    </JotaiProvider>,
  );

describe('NavigationDrawerInboxDirectMessageItem', () => {
  beforeEach(() => {
    resetJotaiStore();
  });

  it.each([
    ['RED', 'Needs your attention'],
    ['GRAY', 'Has updates'],
  ] as const)(
    'announces a %s direct message as "%s"',
    (attentionLevel, attentionLabel) => {
      renderDirectMessage(attentionLevel);

      expect(
        screen.getByRole('button', {
          name: `Ada Lovelace · ${attentionLabel}`,
        }),
      ).toBeVisible();
    },
  );

  it('announces only the name when the direct message needs no attention', () => {
    renderDirectMessage('NONE');

    expect(screen.getByRole('button', { name: 'Ada Lovelace' })).toBeVisible();
  });
});
