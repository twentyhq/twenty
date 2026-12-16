import { RestApiClient } from 'twenty-client-sdk/rest';

import { type MessengerSettingsView } from 'src/types/messenger-settings-view.type';

export const postMessengerSettingsRouteOrThrow = ({
  routePath,
  body = {},
}: {
  routePath: string;
  body?: Record<string, unknown>;
}): Promise<MessengerSettingsView> =>
  new RestApiClient().post<MessengerSettingsView>(`/s${routePath}`, body);
