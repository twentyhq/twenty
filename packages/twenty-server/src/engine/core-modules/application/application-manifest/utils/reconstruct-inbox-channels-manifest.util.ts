import {
  getInboxChannelRoleUniversalIdentifier,
  type InboxChannelManifest,
} from 'twenty-shared/application';

import { fromFlatAgentChatChannelToInboxChannelManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-agent-chat-channel-to-inbox-channel-manifest.util';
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
    'flatAgentChatChannelMaps' | 'flatAgentChatChannelRoleMaps'
  >;
  resolvableRoleUniversalIdentifiers: ReadonlySet<string>;
}): {
  inboxChannels: InboxChannelManifest[];
  coverage: ApplicationExportCoverageEntry[];
} => {
  const inboxChannels: InboxChannelManifest[] = [];
  const coverage: ApplicationExportCoverageEntry[] = [];
  const flatAgentChatChannelRoles = sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatAgentChatChannelRoleMaps,
  );

  for (const flatAgentChatChannel of sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatAgentChatChannelMaps,
  )) {
    const roleUniversalIdentifiers: string[] = [];

    for (const flatAgentChatChannelRole of flatAgentChatChannelRoles) {
      if (
        flatAgentChatChannelRole.channelUniversalIdentifier !==
        flatAgentChatChannel.universalIdentifier
      ) {
        continue;
      }

      const isReproducible =
        resolvableRoleUniversalIdentifiers.has(
          flatAgentChatChannelRole.roleUniversalIdentifier,
        ) &&
        flatAgentChatChannelRole.universalIdentifier ===
          getInboxChannelRoleUniversalIdentifier({
            applicationUniversalIdentifier:
              flatAgentChatChannelRole.applicationUniversalIdentifier,
            inboxChannelUniversalIdentifier:
              flatAgentChatChannel.universalIdentifier,
            roleUniversalIdentifier:
              flatAgentChatChannelRole.roleUniversalIdentifier,
          });

      if (!isReproducible) {
        coverage.push({
          metadataName: 'agentChatChannelRole',
          universalIdentifier: flatAgentChatChannelRole.universalIdentifier,
          status: ApplicationExportCoverageStatus.UNSUPPORTED,
          reason:
            'inbox channel access a definition cannot express: it targets a role the application does not export, or was not created from a definition',
        });
        continue;
      }

      roleUniversalIdentifiers.push(
        flatAgentChatChannelRole.roleUniversalIdentifier,
      );
      coverage.push(
        buildExportedCoverageEntry({
          metadataName: 'agentChatChannelRole',
          flatEntity: flatAgentChatChannelRole,
        }),
      );
    }

    coverage.push(
      buildExportedCoverageEntry({
        metadataName: 'agentChatChannel',
        flatEntity: flatAgentChatChannel,
      }),
    );
    inboxChannels.push(
      fromFlatAgentChatChannelToInboxChannelManifest({
        flatAgentChatChannel,
        roleUniversalIdentifiers,
      }),
    );
  }

  return { inboxChannels, coverage };
};
