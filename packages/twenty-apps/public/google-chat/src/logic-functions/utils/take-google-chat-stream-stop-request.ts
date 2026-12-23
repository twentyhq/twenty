import { kv } from 'twenty-sdk/logic-function';

import { buildGoogleChatStoppedStreamKvKey } from 'src/logic-functions/utils/build-google-chat-stopped-stream-kv-key';

export const takeGoogleChatStreamStopRequest = async (
  streamMessageName: string,
): Promise<boolean> => {
  const key = buildGoogleChatStoppedStreamKvKey(streamMessageName);

  if ((await kv.get<boolean>(key)) !== true) {
    return false;
  }

  await kv.delete(key).catch(() => undefined);

  return true;
};
