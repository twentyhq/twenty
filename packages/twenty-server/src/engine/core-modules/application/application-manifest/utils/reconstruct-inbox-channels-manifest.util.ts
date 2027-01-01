import {
  getRolePermissionFlagUniversalIdentifier,
  type InboxChannelManifest,
} from 'twenty-shared/application';

import { fromFlatInboxChannelToInboxChannelManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-inbox-channel-to-inbox-channel-manifest.util';
import { type ApplicationExportCoverageEntry } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { buildExportedCoverageEntry } from 'src/engine/core-modules/application/application-manifest/utils/build-exported-coverage-entry.util';
import { sortFlatEntitiesByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/sort-flat-entities-by-universal-identifier.util';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

// The sync never reads name, icon and color back, so the export takes them as they stand
export const reconstructInboxChannelsManifest = ({
  applicationAllFlatEntityMaps,
  resolvableRoleUniversalIdentifiers,
}: {
  applicationAllFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatAgentChatChannelMaps' | 'flatRolePermissionFlagMaps'
  >;
  resolvableRoleUniversalIdentifiers: ReadonlySet<string>;
}): {
  inboxChannels: InboxChannelManifest[];
  coverage: ApplicationExportCoverageEntry[];
} => {
  const inboxChannels: InboxChannelManifest[] = [];
  const coverage: ApplicationExportCoverageEntry[] = [];
  const flatRolePermissionFlags = sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatRolePermissionFlagMaps,
  );

  for (const flatInboxChannel of sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatAgentChatChannelMaps,
  )) {
    const roleUniversalIdentifiers: string[] = [];

    for (const flatRolePermissionFlag of flatRolePermissionFlags) {
      if (
        flatRolePermissionFlag.inboxChannelUniversalIdentifier !==
        flatInboxChannel.universalIdentifier
      ) {
        continue;
      }

      const isReproducible =
        resolvableRoleUniversalIdentifiers.has(
          flatRolePermissionFlag.roleUniversalIdentifier,
        ) &&
        flatRolePermissionFlag.universalIdentifier ===
          getRolePermissionFlagUniversalIdentifier({
            applicationUniversalIdentifier:
              flatRolePermissionFlag.applicationUniversalIdentifier,
            permissionFlagUniversalIdentifier:
              flatRolePermissionFlag.permissionFlagUniversalIdentifier,
            itemUniversalIdentifier: flatInboxChannel.universalIdentifier,
            roleUniversalIdentifier:
              flatRolePermissionFlag.roleUniversalIdentifier,
          });

      if (!isReproducible) {
        coverage.push({
          metadataName: 'rolePermissionFlag',
          universalIdentifier: flatRolePermissionFlag.universalIdentifier,
          status: ApplicationExportCoverageStatus.UNSUPPORTED,
          reason:
            'inbox channel access a definition cannot express: it targets a role the application does not export, or was not created from a definition',
        });
        continue;
      }

      roleUniversalIdentifiers.push(
        flatRolePermissionFlag.roleUniversalIdentifier,
      );
      coverage.push(
        buildExportedCoverageEntry({
          metadataName: 'rolePermissionFlag',
          flatEntity: flatRolePermissionFlag,
        }),
      );
    }

    coverage.push(
      buildExportedCoverageEntry({
        metadataName: 'agentChatChannel',
        flatEntity: flatInboxChannel,
      }),
    );
    inboxChannels.push(
      fromFlatInboxChannelToInboxChannelManifest({
        flatInboxChannel,
        roleUniversalIdentifiers,
      }),
    );
  }

  return { inboxChannels, coverage };
};
