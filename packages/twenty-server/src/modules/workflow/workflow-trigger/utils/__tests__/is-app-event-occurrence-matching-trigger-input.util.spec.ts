import { isAppEventOccurrenceMatchingTriggerInput } from 'src/modules/workflow/workflow-trigger/utils/is-app-event-occurrence-matching-trigger-input.util';

const PROPERTIES = { connectedAccountId: 'account-1', messageId: 'message-1' };

describe('isAppEventOccurrenceMatchingTriggerInput', () => {
  it('should match every occurrence when the trigger has no input', () => {
    expect(
      isAppEventOccurrenceMatchingTriggerInput({
        input: undefined,
        properties: PROPERTIES,
      }),
    ).toBe(true);
  });

  it('should match when every input value equals the property', () => {
    expect(
      isAppEventOccurrenceMatchingTriggerInput({
        input: { connectedAccountId: 'account-1' },
        properties: PROPERTIES,
      }),
    ).toBe(true);
  });

  it('should not match another value or a property the occurrence lacks', () => {
    expect(
      isAppEventOccurrenceMatchingTriggerInput({
        input: { connectedAccountId: 'account-2' },
        properties: PROPERTIES,
      }),
    ).toBe(false);
    expect(
      isAppEventOccurrenceMatchingTriggerInput({
        input: { chatId: 'chat-1' },
        properties: PROPERTIES,
      }),
    ).toBe(false);
  });

  it('should ignore cleared input values', () => {
    expect(
      isAppEventOccurrenceMatchingTriggerInput({
        input: { connectedAccountId: '' },
        properties: PROPERTIES,
      }),
    ).toBe(true);
  });
});
