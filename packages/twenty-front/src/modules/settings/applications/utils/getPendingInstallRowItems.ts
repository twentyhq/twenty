import { type ApplicationWithoutRelation } from '@/applications/types/ApplicationWithoutRelation';
import { type SettingsApplicationLifecycleJob } from '@/settings/applications/types/SettingsApplicationLifecycleJob';
import { type SettingsApplicationsTableRowItem } from '@/settings/applications/types/SettingsApplicationsTableRowItem';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import {
  ApplicationLifecycleOperation,
  type MarketplaceApp,
} from '~/generated-metadata/graphql';

export const getPendingInstallRowItems = ({
  applications,
  lifecycleJobs,
  marketplaceApps,
}: {
  applications: Pick<ApplicationWithoutRelation, 'universalIdentifier'>[];
  lifecycleJobs: SettingsApplicationLifecycleJob[];
  marketplaceApps: Pick<
    MarketplaceApp,
    'id' | 'name' | 'description' | 'logoUrl'
  >[];
}): SettingsApplicationsTableRowItem[] => {
  const installedUniversalIdentifiers = new Set(
    applications.map(({ universalIdentifier }) => universalIdentifier),
  );
  const marketplaceAppsByUniversalIdentifier = new Map(
    marketplaceApps.map((marketplaceApp) => [
      marketplaceApp.id,
      marketplaceApp,
    ]),
  );

  return lifecycleJobs.flatMap(({ universalIdentifier, operation }) => {
    const marketplaceApp =
      marketplaceAppsByUniversalIdentifier.get(universalIdentifier);

    if (
      operation !== ApplicationLifecycleOperation.INSTALL ||
      installedUniversalIdentifiers.has(universalIdentifier) ||
      !isDefined(marketplaceApp)
    ) {
      return [];
    }

    return [
      {
        id: universalIdentifier,
        universalIdentifier,
        name: marketplaceApp.name,
        description: marketplaceApp.description,
        logoUrl: marketplaceApp.logoUrl,
        link: getSettingsPath(SettingsPath.AvailableApplicationDetail, {
          availableApplicationId: universalIdentifier,
        }),
      },
    ];
  });
};
