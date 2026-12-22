import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { EventCardCallContent } from '@/activities/timeline-activities/rows/call/components/EventCardCallContent';

const openRecordInSidePanel = jest.fn();

jest.mock('@/side-panel/hooks/useOpenRecordInSidePanel', () => ({
  useOpenRecordInSidePanel: () => ({ openRecordInSidePanel }),
}));

const renderCard = () =>
  render(
    <I18nProvider i18n={i18n}>
      <EventCardCallContent
        call={{
          id: 'call-id',
          title: 'Intro call',
          direction: 'INBOUND',
          status: 'ANSWERED',
          startedAt: null,
          answeredAt: null,
          endedAt: null,
          __typename: 'Call',
        }}
        statusColor="green"
      />
    </I18nProvider>,
  );

describe('EventCardCallContent', () => {
  beforeEach(() => {
    openRecordInSidePanel.mockClear();
  });

  it.each(['{Enter}', ' '])('opens the call with the %s key', async (key) => {
    const user = userEvent.setup();

    renderCard();

    await user.tab();
    expect(
      screen.getByRole('button', { name: /incoming call/i }),
    ).toHaveFocus();

    await user.keyboard(key);

    expect(openRecordInSidePanel).toHaveBeenCalledWith({
      recordId: 'call-id',
      objectNameSingular: 'call',
    });
  });
});
