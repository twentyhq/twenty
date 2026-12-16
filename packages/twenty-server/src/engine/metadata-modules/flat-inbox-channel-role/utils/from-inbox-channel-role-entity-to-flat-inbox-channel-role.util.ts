import { fromEntityToScalarEntity } from 'src/engine/metadata-modules/flat-entity/utils/from-entity-to-scalar-entity.util';
import { type FlatInboxChannelRole } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role.type';
import { type FromEntityToFlatEntityArgs } from 'src/engine/workspace-cache/types/from-entity-to-flat-entity-args.type';
import { resolveManyToOneRelationIdsToUniversalIdentifiers } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-many-to-one-relation-ids-to-universal-identifiers.util';

export const fromInboxChannelRoleEntityToFlatInboxChannelRole = (
  args: FromEntityToFlatEntityArgs<'agentChatChannelRole'>,
): FlatInboxChannelRole => {
  const { entity } = args;

  const scalarEntity = fromEntityToScalarEntity({
    metadataName: 'agentChatChannelRole',
    entity,
  });

  const relationUniversalIdentifiers =
    resolveManyToOneRelationIdsToUniversalIdentifiers({
      metadataName: 'agentChatChannelRole',
      ...args,
    });

  return {
    ...scalarEntity,
    ...relationUniversalIdentifiers,
  };
};
