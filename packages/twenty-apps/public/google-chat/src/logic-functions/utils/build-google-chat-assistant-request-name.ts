const GOOGLE_CHAT_ASSISTANT_REQUEST_NAME_MAX_LENGTH = 60;

export const buildGoogleChatAssistantRequestName = (
  requestText: string,
): string => {
  const characters = [...requestText];

  if (characters.length <= GOOGLE_CHAT_ASSISTANT_REQUEST_NAME_MAX_LENGTH) {
    return requestText;
  }

  return `${characters
    .slice(0, GOOGLE_CHAT_ASSISTANT_REQUEST_NAME_MAX_LENGTH - 1)
    .join('')}…`;
};
