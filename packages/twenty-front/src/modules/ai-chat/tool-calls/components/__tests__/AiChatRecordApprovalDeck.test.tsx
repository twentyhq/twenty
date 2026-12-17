import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { useState } from 'react';

import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';

const answerAiChatToolCall = jest.fn();
jest.mock('@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall', () => ({
  useAnswerAiChatToolCall: () => ({ answerAiChatToolCall }),
}));

jest.mock('@/ai-chat/tool-calls/components/AiChatRecordApprovalReview', () => ({
  AiChatRecordApprovalReview: ({
    onSelectedToolCallIdsChange,
  }: {
    onSelectedToolCallIdsChange: (toolCallIds: string[]) => void;
  }) => (
    <button onClick={() => onSelectedToolCallIdsChange(['Ada', 'Joan'])}>
      Skip Grace
    </button>
  ),
}));

const buildRecordCreation = (
  firstName: string,
): AiChatPendingRecordApproval => ({
  toolCallId: firstName,
  proposal: {
    toolName: 'create_person',
    toolLabel: 'Create person',
    summary: firstName,
    arguments: { city: firstName },
    template: 'recordCreate',
    objectNameSingular: 'person',
  },
});

const RECORD_CREATIONS = ['Ada', 'Grace', 'Joan'].map(buildRecordCreation);

const RECORD_UPDATE: AiChatPendingRecordApproval = {
  toolCallId: 'update-ada',
  proposal: {
    toolName: 'update_person',
    toolLabel: 'Update person',
    summary: 'Ada',
    arguments: { city: 'London' },
    template: 'recordUpdate',
    objectNameSingular: 'person',
    recordId: 'ada-id',
  },
};

const AiChatRecordApprovalDeckWithSelection = ({
  recordApprovals,
}: {
  recordApprovals: AiChatPendingRecordApproval[];
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <AiChatRecordApprovalDeck
      recordApprovals={recordApprovals}
      activeIndex={activeIndex}
      onActiveIndexChange={setActiveIndex}
    />
  );
};

const renderDeck = ({
  store = createStore(),
  recordApprovals = RECORD_CREATIONS,
}: {
  store?: ReturnType<typeof createStore>;
  recordApprovals?: AiChatPendingRecordApproval[];
} = {}) =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={store}>
        <AiChatTestInstance>
          <AiChatRecordApprovalDeckWithSelection
            recordApprovals={recordApprovals}
          />
        </AiChatTestInstance>
      </Provider>
    </I18nProvider>,
  );

const getAnswers = () =>
  answerAiChatToolCall.mock.calls.map(([{ toolCallId, response }]) => [
    toolCallId,
    response.decision,
  ]);

jest.mock(
  '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord',
  () => ({
    AiChatToolCallApprovalRecord: () => null,
  }),
);

jest.mock(
  '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChanges',
  () => ({
    AiChatToolCallApprovalRecordChanges: ({
      onChange,
    }: {
      onChange: (fieldName: string, value: unknown) => void;
    }) => <button onClick={() => onChange('city', 'Paris')}>Edit city</button>,
  }),
);

describe('AiChatRecordApprovalDeck', () => {
  beforeEach(() => {
    answerAiChatToolCall.mockReset().mockResolvedValue(true);
  });

  it('approves the selected records and rejects the skipped ones', async () => {
    const user = userEvent.setup();

    renderDeck();

    await user.click(screen.getByRole('button', { name: 'Skip Grace' }));
    await user.click(screen.getByRole('button', { name: 'Create 2' }));

    await waitFor(() =>
      expect(getAnswers()).toEqual([
        ['Ada', 'approve'],
        ['Grace', 'reject'],
        ['Joan', 'approve'],
      ]),
    );
  });

  it('rejects every record when the person denies', async () => {
    const user = userEvent.setup();

    renderDeck();

    await user.click(screen.getByRole('button', { name: 'Skip' }));

    await waitFor(() =>
      expect(getAnswers()).toEqual([
        ['Ada', 'reject'],
        ['Grace', 'reject'],
        ['Joan', 'reject'],
      ]),
    );
  });

  it('sends the values edited on a single record update', async () => {
    const user = userEvent.setup();

    renderDeck({ recordApprovals: [RECORD_UPDATE, ...RECORD_CREATIONS] });

    await user.click(screen.getByRole('button', { name: 'Edit city' }));
    await user.click(screen.getByRole('button', { name: 'Update person' }));

    await waitFor(() =>
      expect(answerAiChatToolCall).toHaveBeenCalledWith(
        expect.objectContaining({
          toolCallId: 'update-ada',
          response: { decision: 'approve', arguments: { city: 'Paris' } },
        }),
      ),
    );
  });

  it('moves the front approval to the back when pulling the stack without answering', async () => {
    const user = userEvent.setup();
    renderDeck({ recordApprovals: [RECORD_UPDATE, ...RECORD_CREATIONS] });
    const edge = screen.getByRole('button', { name: 'Show request 2 of 2' });

    await user.pointer([
      { keys: '[MouseLeft>]', target: edge, coords: { y: 80 } },
      { target: edge, coords: { y: 180 } },
    ]);
    await user.pointer({
      keys: '[/MouseLeft]',
      target: screen.getByText('Create 3'),
    });
    await waitFor(() => expect(screen.queryByText('Update person')).toBeNull());
    expect(screen.getByRole('button', { name: 'Create 3' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Show request 1 of 2' }),
    ).toBeVisible();
    expect(answerAiChatToolCall).not.toHaveBeenCalled();
  });

  it('counts records, not cards, in the approve all label', () => {
    renderDeck({ recordApprovals: [RECORD_UPDATE, ...RECORD_CREATIONS] });

    expect(
      screen.getByRole('button', { name: 'Approve all 4' }),
    ).toBeInTheDocument();
  });

  it('lets the person answer again when an answer fails', async () => {
    const user = userEvent.setup();
    answerAiChatToolCall.mockResolvedValue(false);

    renderDeck();

    await user.click(screen.getByRole('button', { name: 'Create 3' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Create 3' })).toBeEnabled(),
    );
    expect(answerAiChatToolCall).toHaveBeenCalledTimes(1);
  });

  it('keeps answering in its conversation when the person opens another one', async () => {
    const user = userEvent.setup();
    const store = createStore();
    store.set(newAiChatThreadIdState.atom, 'thread-1');
    answerAiChatToolCall.mockImplementation(async () => {
      store.set(newAiChatThreadIdState.atom, 'thread-2');

      return true;
    });

    renderDeck({ store });

    await user.click(screen.getByRole('button', { name: 'Create 3' }));

    await waitFor(() => expect(answerAiChatToolCall).toHaveBeenCalledTimes(3));
    expect(
      answerAiChatToolCall.mock.calls.map(([{ threadId }]) => threadId),
    ).toEqual(['thread-1', 'thread-1', 'thread-1']);
  });
});
