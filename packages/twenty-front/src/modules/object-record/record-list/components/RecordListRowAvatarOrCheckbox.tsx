import { useRecordChipData } from '@/object-record/hooks/useRecordChipData';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useToggleRecordSelection } from '@/object-record/record-selection/hooks/useToggleRecordSelection';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Checkbox } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledContainer = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  height: calc(${themeCssVariables.icon.size.sm} * 1px);
  justify-content: center;
  position: relative;
  width: calc(${themeCssVariables.icon.size.sm} * 1px);
`;

const StyledCheckboxContainer = styled.div`
  display: flex;
  opacity: 0;
  pointer-events: none;
  position: absolute;
`;

type RecordListRowAvatarOrCheckboxProps = {
  record: ObjectRecord;
  isSelected: boolean;
};

export const RecordListRowAvatarOrCheckbox = ({
  record,
  isSelected,
}: RecordListRowAvatarOrCheckboxProps) => {
  const { t } = useLingui();
  const { objectNameSingular } = useRecordIndexContextOrThrow();

  const { recordChipData } = useRecordChipData({ objectNameSingular, record });
  const { toggleRecordSelection } = useToggleRecordSelection();

  return (
    <StyledContainer className="record-list-row-avatar-or-checkbox">
      <AvatarOrIcon
        name={recordChipData.name}
        colorSeed={record.id}
        shape={recordChipData.avatarShape}
        src={getAbsoluteImageUrl(recordChipData.avatarUrl ?? '')}
      />
      <StyledCheckboxContainer
        className="record-list-row-checkbox"
        onClick={(event) => event.stopPropagation()}
      >
        <Checkbox
          hoverable
          checked={isSelected}
          aria-label={t`Select row`}
          onClick={(event) =>
            toggleRecordSelection({
              recordId: record.id,
              shouldSelectRange: event.shiftKey,
            })
          }
        />
      </StyledCheckboxContainer>
    </StyledContainer>
  );
};
