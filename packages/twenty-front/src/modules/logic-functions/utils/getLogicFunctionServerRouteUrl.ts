import { ApiPath } from 'twenty-shared/types';

export const getLogicFunctionServerRouteUrl = ({
  serverBaseUrl,
  applicationRegistrationId,
  logicFunctionUniversalIdentifier,
}: {
  serverBaseUrl: string;
  applicationRegistrationId: string;
  logicFunctionUniversalIdentifier: string;
}) =>
  `${serverBaseUrl.replace(/\/+$/, '')}/${ApiPath.Webhooks}/server/${applicationRegistrationId}/${logicFunctionUniversalIdentifier}`;
