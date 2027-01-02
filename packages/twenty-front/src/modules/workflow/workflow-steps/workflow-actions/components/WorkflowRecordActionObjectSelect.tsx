import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useObjectMetadataSelectHelpers } from '@/object-metadata/hooks/useObjectMetadataSelectHelpers';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useLingui } from '@lingui/react/macro';
import { canObjectBeManagedByAutomation } from 'twenty-shared/workflow';

type WorkflowRecordActionObjectSelectProps = {
  dropdownId: string;
  value: string;
  onChange: (objectNameSingular: string) => void;
  disabled?: boolean;
};

export const WorkflowRecordActionObjectSelect = ({
  dropdownId,
  value,
  onChange,
  disabled,
}: WorkflowRecordActionObjectSelectProps) => {
  const { t } = useLingui();
  const { getSelectIconPropsFromObjectMetadataItem } =
    useObjectMetadataSelectHelpers();
  const { activeNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();

  return (
    <Select
      dropdownId={dropdownId}
      label={t`Object`}
      fullWidth
      disabled={disabled}
      value={value}
      emptyOption={{ label: t`Select an option`, value: '' }}
      options={activeNonSystemObjectMetadataItems
        .filter(({ nameSingular }) =>
          canObjectBeManagedByAutomation({ nameSingular }),
        )
        .map((objectMetadataItem) => ({
          label: objectMetadataItem.labelPlural,
          value: objectMetadataItem.nameSingular,
          ...getSelectIconPropsFromObjectMetadataItem(objectMetadataItem),
        }))}
      onChange={onChange}
      withSearchInput
      dropdownSideOffset={4}
      dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
    />
  );
};
