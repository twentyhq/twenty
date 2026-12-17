import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { type AssignInboxThreadInput } from 'twenty-shared/application';

export const assignInboxThread = async (
  input: AssignInboxThreadInput,
): Promise<void> => {
  const client = new MetadataApiClient();

  await client.mutation({
    assignAgentChatThread: { __args: input },
  });
};
