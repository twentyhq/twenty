export const buildAiChatApplicationRequestContext = (
  applicationAccessToken: string,
) => ({
  headers: { Authorization: `Bearer ${applicationAccessToken}` },
});
