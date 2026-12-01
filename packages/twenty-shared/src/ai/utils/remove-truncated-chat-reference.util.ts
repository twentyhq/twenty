const TRUNCATED_CHAT_REFERENCE_REGEX = /^\[\[[a-zA-Z]+:[^\]]*$/;

export const removeTruncatedChatReference = (text: string): string => {
  const lastChatReferenceStartIndex = text.lastIndexOf('[[');

  if (
    lastChatReferenceStartIndex === -1 ||
    !TRUNCATED_CHAT_REFERENCE_REGEX.test(
      text.slice(lastChatReferenceStartIndex),
    )
  ) {
    return text;
  }

  return text.slice(0, lastChatReferenceStartIndex);
};
