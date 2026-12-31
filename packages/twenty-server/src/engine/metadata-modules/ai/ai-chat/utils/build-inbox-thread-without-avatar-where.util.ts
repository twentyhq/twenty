import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { type FindOptionsWhere, IsNull } from 'typeorm';

import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

export const buildInboxThreadWithoutAvatarWhere = ({
  flatFieldMetadataMaps,
}: {
  flatFieldMetadataMaps: Pick<
    FlatEntityMaps<FlatFieldMetadata>,
    'byUniversalIdentifier'
  >;
}): Pick<FindOptionsWhere<InboxThreadWorkspaceEntity>, 'avatar'> => {
  const avatarFlatFieldMetadata =
    flatFieldMetadataMaps.byUniversalIdentifier[
      STANDARD_OBJECTS.inboxThread.fields.avatar.universalIdentifier
    ];

  if (avatarFlatFieldMetadata?.type === FieldMetadataType.AVATAR) {
    return {
      avatar: { iconName: IsNull(), emoji: IsNull(), files: IsNull() },
    };
  }

  return { avatar: IsNull() };
};
