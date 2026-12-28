import { isDefined } from 'twenty-shared/utils';

import { type ToolingBuild } from '@/app/types/tooling-result.type';

export const toDeclaredInstalledApplications = (
  installedApplications: NonNullable<ToolingBuild['installedApplications']>,
) =>
  installedApplications.map(({ universalIdentifier, version }) => ({
    universalIdentifier,
    ...(isDefined(version) ? { version } : {}),
  }));
