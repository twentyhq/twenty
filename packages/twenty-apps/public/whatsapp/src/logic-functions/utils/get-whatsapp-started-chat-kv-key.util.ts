export const getWhatsappStartedChatKvKey = ({
  connectedAccountId,
  chatId,
}: {
  connectedAccountId: string;
  chatId: string;
}): string => `whatsapp-started-chat:${connectedAccountId}:${chatId}`;
