import { getSettingsFormAiReplyPreview } from '@/settings-form-ai/utils/getSettingsFormAiReplyPreview';

describe('getSettingsFormAiReplyPreview', () => {
  it('flattens the answer to one line of plain text', () => {
    expect(
      getSettingsFormAiReplyPreview({
        text: 'Set the **condition**.\n\n- Message: `Required`',
        error: null,
      }),
    ).toBe('Set the condition. - Message: Required');
  });

  it('falls back to the error when there is no answer', () => {
    expect(
      getSettingsFormAiReplyPreview({ text: '', error: 'Network error' }),
    ).toBe('Network error');
  });

  it('returns nothing when there is nothing to preview', () => {
    expect(getSettingsFormAiReplyPreview({ text: '', error: null })).toBeNull();
  });
});
