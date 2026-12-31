import { createUnionType } from '@nestjs/graphql';

import { TriggerAppEventSettingsDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger-app-event-settings.dto';
import { TriggerCronSettingsDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger-cron-settings.dto';
import { TriggerDatabaseEventSettingsDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger-database-event-settings.dto';
import { TriggerRouteSettingsDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger-route-settings.dto';

// Resolved from the class of the value, so settings must be instances of these
export const TriggerSettingsUnion = createUnionType({
  name: 'TriggerSettings',
  types: () =>
    [
      TriggerCronSettingsDTO,
      TriggerDatabaseEventSettingsDTO,
      TriggerAppEventSettingsDTO,
      TriggerRouteSettingsDTO,
    ] as const,
});
