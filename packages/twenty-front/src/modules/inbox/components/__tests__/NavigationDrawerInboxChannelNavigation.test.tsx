import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { NavigationDrawerInboxChannelNavigation } from '@/inbox/components/NavigationDrawerInboxChannelNavigation';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { type InboxAttentionCount } from '@/inbox/types/InboxAttentionCount';
import { type InboxChannelView } from '@/inbox/types/InboxChannelView';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import {
  AgentChatChannelAssignmentFilter,
  AgentChatChannelThreadFilter,
  AgentChatChannelThreadStatus,
  InboxAttentionLevel,
} from '~/generated-metadata/graphql';
import { messages } from '~/locales/generated/en';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const SALES_CHANNEL: AiChatChannel = {
  id: 'sales',
  name: 'Sales',
  icon: 'IconBrandShopee',
  color: 'green',
  isAccessible: true,
  applicationId: 'workspace-custom-application-id',
  position: 1,
  roleIds: [],
};

const SALES_OPEN_VIEW: InboxChannelView = {
  channelId: SALES_CHANNEL.id,
  channelStatus: AgentChatChannelThreadStatus.OPEN,
  assignment: AgentChatChannelAssignmentFilter.ANY,
  filter: AgentChatChannelThreadFilter.ANY,
};

const renderChannel = ({
  attention,
  isActive = false,
}: {
  attention: InboxAttentionCount;
  isActive?: boolean;
}) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <MockedProvider>
          <MemoryRouter initialEntries={['/inbox']}>
            <NavigationDrawerInboxChannelNavigation
              channel={SALES_CHANNEL}
              attention={attention}
              channelView={isActive ? SALES_OPEN_VIEW : null}
              isActive={isActive}
            />
          </MemoryRouter>
        </MockedProvider>
      </I18nProvider>
    </JotaiProvider>,
  );

describe('NavigationDrawerInboxChannelNavigation', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(isNavigationDrawerExpandedState.atom, true);
  });

  it.each([InboxAttentionLevel.RED, InboxAttentionLevel.GRAY])(
    'shows the channel as unread when %s chats need attention',
    (level) => {
      renderChannel({ attention: { count: 2, level } });

      expect(
        screen.getByRole('button', { name: /^Sales\s*, unread/ }),
      ).toBeVisible();
    },
  );

  it('shows the channel as read when nothing needs attention', () => {
    renderChannel({ attention: { count: 0, level: InboxAttentionLevel.NONE } });

    expect(screen.getByRole('button', { name: 'Sales' })).toBeVisible();
  });

  it.each([
    [InboxAttentionLevel.RED, 'red'],
    [InboxAttentionLevel.GRAY, 'tertiary'],
  ] as const)(
    'colors the Open count by the %s channel level',
    (level, expectedBadgeColor) => {
      renderChannel({ attention: { count: 3, level }, isActive: true });

      expect(
        screen.getByRole('button', { name: /^Open\s*, unread\s*·\s*3$/ }),
      ).toBeVisible();
      expect(screen.getByText('3')).toHaveAttribute(
        'data-badge-color',
        expectedBadgeColor,
      );
    },
  );
});
