import { useRecordChipData } from '@/object-record/hooks/useRecordChipData';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Checkbox } from 'twenty-ui/primitives/input';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledContainer = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  height: 14px;
  justify-content: center;
  position: relative;
  width: 14px;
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
  onSelectionToggle: ({
    shouldSelectRange,
  }: {
    shouldSelectRange: boolean;
  }) => void;
};

export const RecordListRowAvatarOrCheckbox = ({
  record,
  isSelected,
  onSelectionToggle,
}: RecordListRowAvatarOrCheckboxProps) => {
  const { t } = useLingui();
  const { objectNameSingular } = useRecordIndexContextOrThrow();

  const { recordChipData } = useRecordChipData({ objectNameSingular, record });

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
            onSelectionToggle({ shouldSelectRange: event.shiftKey })
          }
        />
      </StyledCheckboxContainer>
    </StyledContainer>
  );
};
