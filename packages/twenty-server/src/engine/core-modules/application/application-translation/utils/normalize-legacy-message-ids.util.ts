// Apps published before Lingui 6 stored base64 message ids; Lingui 6 ids are the base64url form of the same hash
export const normalizeLegacyMessageIds = (
  messages: Record<string, string>,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(messages).map(([messageId, translation]) => [
      messageId.replace(/\+/g, '-').replace(/\//g, '_'),
      translation,
    ]),
  );
