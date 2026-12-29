import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { AVATAR_PROPERTIES_BY_SIZE } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { RecordIdentifierBarAvatarPicker } from '@/object-record/record-show/components/RecordIdentifierBarAvatarPicker';
import { type ObjectRecordIdentifier } from '@/object-record/types/ObjectRecordIdentifier';
import { getRecordAvatarDataFromObjectRecordIdentifier } from '@/object-record/utils/getRecordAvatarDataFromObjectRecordIdentifier';

const StyledAvatar = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  height: ${AVATAR_PROPERTIES_BY_SIZE.lg.width};
  justify-content: center;
  margin-inline: ${themeCssVariables.spacing[0.5]}
    calc(-1 * ${themeCssVariables.spacing[0.5]});
  width: ${AVATAR_PROPERTIES_BY_SIZE.lg.width};
`;

type RecordBreadcrumbAvatarProps = {
  objectNameSingular: string;
  objectRecordId: string;
  recordIdentifier: ObjectRecordIdentifier;
  avatarFieldMetadataItem: FieldMetadataItem | undefined;
};

export const RecordBreadcrumbAvatar = ({
  objectNameSingular,
  objectRecordId,
  recordIdentifier,
  avatarFieldMetadataItem,
}: RecordBreadcrumbAvatarProps) => {
  if (!isDefined(avatarFieldMetadataItem)) {
    return (
      <StyledAvatar>
        <RecordAvatar
          recordChipData={getRecordAvatarDataFromObjectRecordIdentifier(
            recordIdentifier,
          )}
          size="md"
        />
      </StyledAvatar>
    );
  }

  return (
    <StyledAvatar>
      <RecordIdentifierBarAvatarPicker
        objectNameSingular={objectNameSingular}
        objectRecordId={objectRecordId}
        avatarFieldMetadataItem={avatarFieldMetadataItem}
        recordIdentifier={recordIdentifier}
        avatarSize="md"
      />
    </StyledAvatar>
  );
};
