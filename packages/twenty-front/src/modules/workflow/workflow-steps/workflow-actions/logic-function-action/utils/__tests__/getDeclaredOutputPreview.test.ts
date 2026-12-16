import { getDeclaredOutputPreview } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/utils/getDeclaredOutputPreview';

describe('getDeclaredOutputPreview', () => {
  it('shows the type of each leaf, nested objects included', () => {
    expect(
      getDeclaredOutputPreview({
        chatId: { isLeaf: true, type: 'string', label: 'chatId', value: null },
        sender: {
          isLeaf: false,
          type: 'object',
          label: 'sender',
          value: {
            isBot: {
              isLeaf: true,
              type: 'boolean',
              label: 'isBot',
              value: null,
            },
          },
        },
      }),
    ).toEqual({ chatId: 'string', sender: { isBot: 'boolean' } });
  });
});
