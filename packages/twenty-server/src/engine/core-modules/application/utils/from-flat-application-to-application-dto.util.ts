import { type ApplicationDTO } from 'src/engine/core-modules/application/dtos/application.dto';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

export const fromFlatApplicationToApplicationDto = ({
  canBeUninstalled,
  autoUpgrade,
  createdAt,
  description,
  id,
  logo,
  name,
  packageJsonChecksum,
  packageJsonFileId,
  yarnLockChecksum,
  yarnLockFileId,
  availablePackages,
  universalIdentifier,
  applicationRegistrationId,
  version,
  settingsCustomTabFrontComponentId,
  healthCheckLogicFunctionId,
  isUserHealthCheckEnabled,
}: FlatApplication): ApplicationDTO => {
  return {
    canBeUninstalled,
    autoUpgrade,
    createdAt: new Date(createdAt),
    description: description ?? undefined,
    id,
    logo: logo ?? undefined,
    name,
    objects: [],
    packageJsonChecksum: packageJsonChecksum ?? undefined,
    packageJsonFileId: packageJsonFileId ?? undefined,
    yarnLockChecksum: yarnLockChecksum ?? undefined,
    yarnLockFileId: yarnLockFileId ?? undefined,
    availablePackages: availablePackages ?? {},
    universalIdentifier,
    applicationRegistrationId: applicationRegistrationId ?? undefined,
    version: version ?? undefined,
    settingsCustomTabFrontComponentId:
      settingsCustomTabFrontComponentId ?? undefined,
    healthCheckLogicFunctionId: healthCheckLogicFunctionId ?? undefined,
    runHealthCheckOnUserPreferences: isUserHealthCheckEnabled ?? false,
  };
};
