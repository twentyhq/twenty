import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { AVATAR_PROPERTIES_BY_SIZE } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { RecordIdentifierBarAvatarPicker } from '@/object-record/record-show/components/RecordIdentifierBarAvatarPicker';
import { useRecordIdentifierTitle } from '@/object-record/record-show/hooks/useRecordIdentifierTitle';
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
};

export const RecordBreadcrumbAvatar = ({
  objectNameSingular,
  objectRecordId,
}: RecordBreadcrumbAvatarProps) => {
  const { recordIdentifier, avatarImageIdentifierFieldMetadataItem } =
    useRecordIdentifierTitle({ objectNameSingular, objectRecordId });

  if (!isDefined(recordIdentifier)) {
    return null;
  }

  if (!isDefined(avatarImageIdentifierFieldMetadataItem)) {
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
        avatarFieldMetadataItem={avatarImageIdentifierFieldMetadataItem}
        recordIdentifier={recordIdentifier}
        avatarSize="md"
      />
    </StyledAvatar>
  );
};
