import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { InboxPersonalViewDropdown } from '@/inbox/components/InboxPersonalViewDropdown';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { messages } from '~/locales/generated/en';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

jest.mock('@/inbox/hooks/useInboxAttention', () => ({
  useInboxAttention: () => ({
    triageCounts: {
      openCount: 8,
      needsInputCount: 4,
      mentionedCount: 2,
      assignedToMeCount: 1,
      assignedCount: 3,
      unassignedCount: 0,
    },
  }),
}));

jest.mock('@/inbox/hooks/useOpenInboxPresetFilter', () => ({
  useOpenInboxPresetFilter: () => ({ openInboxPresetFilter: jest.fn() }),
}));

const renderDropdown = () =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <InboxPersonalViewDropdown />
      </I18nProvider>
    </JotaiProvider>,
  );

describe('InboxPersonalViewDropdown', () => {
  beforeEach(() => {
    resetJotaiStore();
  });

  it.each([
    [/^Open\b/, '8'],
    [/^Needs input\b/, '4'],
    [/^Mentions\b/, '2'],
    [/^Assigned to me\b/, '1'],
    [/^Assigned(?! to me)\b/, '3'],
  ])('shows the inbox attention view count on %s', async (name, count) => {
    renderDropdown();

    await userEvent.click(screen.getByRole('button', { name: 'Filter chats' }));

    const option = await screen.findByRole('menuitemradio', { name });

    expect(within(option).getByText(count)).toBeVisible();
  });

  it('shows no count on a view without chats', async () => {
    renderDropdown();

    await userEvent.click(screen.getByRole('button', { name: 'Filter chats' }));

    const option = await screen.findByRole('menuitemradio', {
      name: /^Unassigned\b/,
    });

    expect(option).toHaveAccessibleName('Unassigned');
  });
});
