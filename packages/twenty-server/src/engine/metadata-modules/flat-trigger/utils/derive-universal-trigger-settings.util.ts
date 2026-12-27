import {
  type AgentTrigger,
  type TriggerRouteSettings,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatTriggerDerivationLookup } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-derivation-lookup.type';
import { deriveUniversalTriggerDatabaseEventSettings } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-trigger-database-event-settings.util';
import { validateFlatTriggerCronSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-cron-settings.util';
import { validateFlatTriggerRouteSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-route-settings.util';
import { isTriggerDatabaseEventSettingsResolved } from 'src/engine/metadata-modules/flat-trigger/utils/is-trigger-database-event-settings-resolved.util';

export type LegacyTriggerSettings =
  | {
      [TAgentTrigger in AgentTrigger as TAgentTrigger['type']]: Pick<
        TAgentTrigger,
        'type' | 'settings'
      >;
    }[AgentTrigger['type']]
  | { type: 'ROUTE'; settings: TriggerRouteSettings };

// Undefined for a trigger that could never fire, or that the trigger entity cannot express: no row is produced for it
export const deriveUniversalTriggerSettings = ({
  legacyTrigger,
  applicationUniversalIdentifier,
  canListenToOtherApplications = false,
  lookup,
}: {
  legacyTrigger: LegacyTriggerSettings;
  applicationUniversalIdentifier: string;
  // Only workflows receive the events of another application
  canListenToOtherApplications?: boolean;
  lookup: FlatTriggerDerivationLookup;
}): UniversalTriggerSettings | undefined => {
  switch (legacyTrigger.type) {
    // A logic function may store a pattern that is no cron pattern, which never ran
    case 'CRON':
      return validateFlatTriggerCronSettings({
        universalSettings: legacyTrigger.settings,
      }).length === 0
        ? legacyTrigger.settings
        : undefined;
    case 'DATABASE_EVENT': {
      const universalSettings = deriveUniversalTriggerDatabaseEventSettings({
        settings: legacyTrigger.settings,
        lookup,
      });

      return isDefined(universalSettings) &&
        isTriggerDatabaseEventSettingsResolved(universalSettings)
        ? universalSettings
        : undefined;
    }
    case 'APP_EVENT': {
      const { eventUniversalIdentifier } = legacyTrigger.settings;
      const eventApplicationUniversalIdentifier = lookup.eventMaps
        .map((maps) => maps.byUniversalIdentifier[eventUniversalIdentifier])
        .find(isDefined)?.applicationUniversalIdentifier;

      return isDefined(eventApplicationUniversalIdentifier) &&
        (canListenToOtherApplications ||
          eventApplicationUniversalIdentifier ===
            applicationUniversalIdentifier)
        ? { eventUniversalIdentifier }
        : undefined;
    }
    // A stored route may hold a path or a method no request can match
    case 'ROUTE':
      return validateFlatTriggerRouteSettings({
        universalSettings: legacyTrigger.settings,
      }).length === 0
        ? legacyTrigger.settings
        : undefined;
  }
};
