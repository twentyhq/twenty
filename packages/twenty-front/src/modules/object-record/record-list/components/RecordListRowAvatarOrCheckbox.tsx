import { useRecordChipData } from '@/object-record/hooks/useRecordChipData';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useToggleRecordSelection } from '@/object-record/record-selection/hooks/useToggleRecordSelection';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';
import { useAtomComponentFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateValue';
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

const StyledAvatarContainer = styled.div`
  display: flex;
`;

const StyledCheckboxContainer = styled.div`
  display: flex;
  opacity: 0;
  pointer-events: none;
  position: absolute;
`;

type RecordListRowAvatarOrCheckboxProps = {
  record: ObjectRecord;
};

export const RecordListRowAvatarOrCheckbox = ({
  record,
}: RecordListRowAvatarOrCheckboxProps) => {
  const { t } = useLingui();
  const { objectNameSingular } = useRecordIndexContextOrThrow();

  const { recordChipData } = useRecordChipData({ objectNameSingular, record });

  const isRecordSelected = useAtomComponentFamilyStateValue(
    isRecordSelectedComponentFamilyState,
    record.id,
  );
  const { toggleRecordSelection } = useToggleRecordSelection();

  return (
    <StyledContainer>
      <StyledAvatarContainer className="record-list-row-avatar">
        <AvatarOrIcon
          name={recordChipData.name}
          colorSeed={record.id}
          shape={recordChipData.avatarShape}
          src={getAbsoluteImageUrl(recordChipData.avatarUrl ?? '')}
        />
      </StyledAvatarContainer>
      <StyledCheckboxContainer
        className="record-list-row-checkbox"
        onClick={(event) => event.stopPropagation()}
      >
        <Checkbox
          hoverable
          checked={isRecordSelected}
          aria-label={t`Select row`}
          onClick={(event) => {
            toggleRecordSelection({
              recordId: record.id,
              shouldSelectRange: event.shiftKey,
            });
          }}
        />
      </StyledCheckboxContainer>
    </StyledContainer>
  );
};
