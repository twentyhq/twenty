import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { RecordFilterOperand } from 'twenty-shared/types';
import { IconFilter } from 'twenty-ui/icon';

type AnyFieldSearchChipProps = {
  isEditorOpen: boolean;
};

export const AnyFieldSearchChip = ({
  isEditorOpen,
}: AnyFieldSearchChipProps) => {
  const { t } = useLingui();

  const { closeDropdown } = useCloseDropdown();

  const [anyFieldFilterValue, setAnyFieldFilterValue] = useAtomComponentState(
    anyFieldFilterValueComponentState,
  );

  const handleRemoveClick = () => {
    closeDropdown();
    setAnyFieldFilterValue('');
  };

  return (
    <RecordFilterChip
      fieldLabel={t`Any field`}
      operand={RecordFilterOperand.CONTAINS}
      valueLabel={anyFieldFilterValue}
      Icon={IconFilter}
      isEditorOpen={isEditorOpen}
      onRemove={handleRemoveClick}
    />
  );
};
