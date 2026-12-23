export const getLogicFunctionServerRouteUrl = ({
  serverUrl,
  applicationRegistrationId,
  logicFunctionUniversalIdentifier,
}: {
  serverUrl: string;
  applicationRegistrationId: string;
  logicFunctionUniversalIdentifier: string;
}): string => {
  // Must match TWENTY_SERVER_ROUTES_URL character for character: apps compare incoming URLs against it.
  const serverUrlWithoutTrailingSlash = serverUrl.endsWith('/')
    ? serverUrl.slice(0, -1)
    : serverUrl;

  return `${serverUrlWithoutTrailingSlash}/webhooks/server/${applicationRegistrationId}/${logicFunctionUniversalIdentifier}`;
};
