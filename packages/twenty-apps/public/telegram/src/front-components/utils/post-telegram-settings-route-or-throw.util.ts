import { RestApiClient } from 'twenty-client-sdk/rest';

import { type TelegramSettingsView } from 'src/types/telegram-settings-view.type';

export const postTelegramSettingsRouteOrThrow = ({
  routePath,
  body = {},
}: {
  routePath: string;
  body?: Record<string, unknown>;
}): Promise<TelegramSettingsView> =>
  new RestApiClient().post<TelegramSettingsView>(`/s${routePath}`, body);
