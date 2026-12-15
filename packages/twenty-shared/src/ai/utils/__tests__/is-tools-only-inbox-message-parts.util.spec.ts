/** @jest-environment node */
import { type ExtendedUIMessagePart } from '@/ai/types/ExtendedUIMessagePart';
import { isToolsOnlyInboxMessageParts } from '@/ai/utils/is-tools-only-inbox-message-parts.util';

const createCompanyPart: ExtendedUIMessagePart = {
  type: 'tool-create_company',
  toolCallId: 'create-company-call',
  state: 'output-available',
  input: {},
  output: { success: true },
};

const erroredCreateCompanyPart: ExtendedUIMessagePart = {
  type: 'tool-create_company',
  toolCallId: 'errored-create-company-call',
  state: 'output-error',
  input: {},
  errorText: 'Failed',
};

const unsuccessfulCreateCompanyPart: ExtendedUIMessagePart = {
  type: 'tool-create_company',
  toolCallId: 'unsuccessful-create-company-call',
  state: 'output-available',
  input: {},
  output: { success: false, error: 'A company with this domain exists' },
};

const runningCreateCompanyPart: ExtendedUIMessagePart = {
  type: 'tool-create_company',
  toolCallId: 'create-company-call',
  state: 'input-available',
  input: {},
};

const pendingQuestionPart: ExtendedUIMessagePart = {
  type: 'tool-ask_question',
  toolCallId: 'ask-question-call',
  state: 'input-available',
  input: {},
};

describe('isToolsOnlyInboxMessageParts', () => {
  it('accepts a turn that thought and ran tools without writing', () => {
    expect(
      isToolsOnlyInboxMessageParts([
        { type: 'step-start' },
        { type: 'reasoning', text: 'Creating the company' },
        createCompanyPart,
        { type: 'text', text: '  ' },
      ]),
    ).toBe(true);
  });

  it('rejects a turn in which a tool threw', () => {
    expect(
      isToolsOnlyInboxMessageParts([
        createCompanyPart,
        erroredCreateCompanyPart,
      ]),
    ).toBe(false);
  });

  it('rejects a turn whose tool reported a failure', () => {
    expect(isToolsOnlyInboxMessageParts([unsuccessfulCreateCompanyPart])).toBe(
      false,
    );
  });

  it('rejects a turn that wrote a reply', () => {
    expect(
      isToolsOnlyInboxMessageParts([
        createCompanyPart,
        { type: 'text', text: 'Done.' },
      ]),
    ).toBe(false);
  });

  it('rejects a turn whose tools have not finished', () => {
    expect(isToolsOnlyInboxMessageParts([runningCreateCompanyPart])).toBe(
      false,
    );
  });

  it('rejects a turn that asks the member something', () => {
    expect(
      isToolsOnlyInboxMessageParts([createCompanyPart, pendingQuestionPart]),
    ).toBe(false);
  });
});
