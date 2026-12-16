import { RestApiClient } from 'twenty-client-sdk/rest';

import { type InstagramSettingsView } from 'src/types/instagram-settings-view.type';

export const postInstagramSettingsRouteOrThrow = ({
  routePath,
  body = {},
}: {
  routePath: string;
  body?: Record<string, unknown>;
}): Promise<InstagramSettingsView> =>
  new RestApiClient().post<InstagramSettingsView>(`/s${routePath}`, body);
