import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { type ObjectRecord } from 'twenty-shared/types';

import { isChannelVisibilityEnforcedByPrincipalBaseAccessRoleForPrincipals } from 'src/engine/permissions/channel-visibility/utils/is-channel-visibility-enforced-by-principal-base-access-role-for-principals.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type ChannelContentViewer } from 'src/engine/permissions/record-read-custom-permissions/types/channel-content-viewer.type';
import { buildChannelContentViewerFromPrincipals } from 'src/engine/permissions/record-read-custom-permissions/utils/build-channel-content-viewer-from-principals.util';
import { redactRecordEventSnapshots } from 'src/engine/permissions/record-read-custom-permissions/utils/redact-record-event-snapshots.util';

export const redactChannelContentInEvents = async <
  TEvent extends ObjectRecordEvent,
>({
  events,
  permissionsPrincipals,
  redactRecords,
}: {
  events: TEvent[];
  permissionsPrincipals: PermissionsPrincipalsWithRolesContext;
  redactRecords: (args: {
    records: ObjectRecord[];
    viewer: ChannelContentViewer;
  }) => Promise<void>;
}): Promise<TEvent[]> => {
  if (
    isChannelVisibilityEnforcedByPrincipalBaseAccessRoleForPrincipals(
      permissionsPrincipals,
    )
  ) {
    return events;
  }

  const viewer = buildChannelContentViewerFromPrincipals(permissionsPrincipals);

  return redactRecordEventSnapshots({
    events,
    redactRecords: (records) => redactRecords({ records, viewer }),
  });
};
