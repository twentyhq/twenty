import { StandardObjectNameSingular } from 'twenty-shared/types';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getAvatarShape } from '@/object-metadata/utils/getAvatarShape';
import { getBasePathToShowPage } from '@/object-metadata/utils/getBasePathToShowPage';
import { type ObjectRecordIdentifier } from '@/object-record/types/ObjectRecordIdentifier';
import { type RecordSummaryAvatarGlyphFields } from '@/object-record/types/RecordSummaryAvatarGlyphFields';
import { getRecordSummaryAvatarGlyph } from '@/object-record/utils/getRecordSummaryAvatarGlyph';
import { isDefined } from 'twenty-shared/utils';

type RecordIdentifierDTO = {
  id: string;
  labelIdentifier: string;
  imageIdentifier?: string | null;
} & RecordSummaryAvatarGlyphFields;

export const recordIdentifierToObjectRecordIdentifier = ({
  recordIdentifier,
  objectMetadataItem,
}: {
  recordIdentifier: RecordIdentifierDTO;
  objectMetadataItem: EnrichedObjectMetadataItem;
}): ObjectRecordIdentifier => {
  const avatarShape = getAvatarShape(objectMetadataItem);

  const basePathToShowPage = getBasePathToShowPage({
    objectNameSingular: objectMetadataItem.nameSingular,
  });

  const isWorkspaceMemberObjectMetadata =
    objectMetadataItem.nameSingular ===
    StandardObjectNameSingular.WorkspaceMember;

  let linkToShowPage = '';

  if (
    objectMetadataItem.nameSingular === StandardObjectNameSingular.NoteTarget ||
    objectMetadataItem.nameSingular === StandardObjectNameSingular.TaskTarget
  ) {
    linkToShowPage = '';
  } else if (
    !isWorkspaceMemberObjectMetadata &&
    isDefined(recordIdentifier.id)
  ) {
    linkToShowPage = `${basePathToShowPage}${recordIdentifier.id}`;
  }

  return {
    id: recordIdentifier.id,
    name: recordIdentifier.labelIdentifier,
    avatarUrl: recordIdentifier.imageIdentifier ?? undefined,
    avatarShape,
    avatarGlyph: getRecordSummaryAvatarGlyph(recordIdentifier),
    linkToShowPage,
  };
};
