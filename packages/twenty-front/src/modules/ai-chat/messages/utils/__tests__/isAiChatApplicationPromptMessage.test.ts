import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { isAiChatApplicationPromptMessage } from '@/ai-chat/messages/utils/isAiChatApplicationPromptMessage';

type ApplicationPromptTestCase = {
  name: string;
  role: ExtendedUIMessage['role'];
  senderWorkspaceMemberId?: string | null;
  senderApplicationId?: string | null;
  expected: boolean;
};

const TEST_CASES: ApplicationPromptTestCase[] = [
  {
    name: 'recognizes a prompt an application sent on its own',
    role: 'user',
    senderApplicationId: 'application',
    expected: true,
  },
  {
    name: 'keeps a member writing through an application as a message',
    role: 'user',
    senderWorkspaceMemberId: 'workspace-member',
    senderApplicationId: 'application',
    expected: false,
  },
  {
    name: 'keeps an application reply as a message',
    role: 'assistant',
    senderApplicationId: 'application',
    expected: false,
  },
  {
    name: 'keeps a member message as a message',
    role: 'user',
    senderWorkspaceMemberId: 'workspace-member',
    expected: false,
  },
];

describe('isAiChatApplicationPromptMessage', () => {
  it.each(TEST_CASES)(
    '$name',
    ({ role, senderWorkspaceMemberId, senderApplicationId, expected }) => {
      expect(
        isAiChatApplicationPromptMessage({
          role,
          metadata: { senderWorkspaceMemberId, senderApplicationId },
        }),
      ).toBe(expected);
    },
  );
});
