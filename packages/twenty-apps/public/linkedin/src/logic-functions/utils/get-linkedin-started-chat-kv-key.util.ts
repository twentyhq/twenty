export const getLinkedinStartedChatKvKey = ({
  connectedAccountId,
  chatId,
}: {
  connectedAccountId: string;
  chatId: string;
}): string => `linkedin-started-chat:${connectedAccountId}:${chatId}`;
