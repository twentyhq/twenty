import { ApplicationStackIcon } from '@/applications/components/ApplicationStackIcon';
import { useActiveFieldMetadataItems } from '@/object-metadata/hooks/useActiveFieldMetadataItems';
import { findCanonicalRecordField } from '@/object-record/record-field/utils/findCanonicalRecordField';
import { isDefined } from 'twenty-shared/utils';
import { useObjectOptionsForBoard } from '@/object-record/object-options-dropdown/hooks/useObjectOptionsForBoard';
import { ObjectOptionsDropdownContext } from '@/object-record/object-options-dropdown/states/contexts/ObjectOptionsDropdownContext';
import { useChangeRecordFieldVisibility } from '@/object-record/record-field/hooks/useChangeRecordFieldVisibility';
import { currentRecordFieldsComponentState } from '@/object-record/record-field/states/currentRecordFieldsComponentState';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { ViewType } from '@/views/types/ViewType';
import { useContext } from 'react';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconEye } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { useLingui } from '@lingui/react/macro';
import { sortByProperty } from '~/utils/array/sortByProperty';

export const ViewFieldsHiddenDropdownSection = () => {
  const { t } = useLingui();
  const { viewType, objectMetadataItem, recordIndexId } = useContext(
    ObjectOptionsDropdownContext,
  );

  const { changeRecordFieldVisibility } =
    useChangeRecordFieldVisibility(recordIndexId);

  const { handleBoardFieldVisibilityChange } = useObjectOptionsForBoard({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordBoardId: recordIndexId,
    viewBarId: recordIndexId,
  });

  const handleChangeFieldVisibility =
    viewType === ViewType.KANBAN
      ? handleBoardFieldVisibilityChange
      : changeRecordFieldVisibility;

  const currentRecordFields = useAtomComponentStateValue(
    currentRecordFieldsComponentState,
  );

  const visibleRecordFields = currentRecordFields.filter(
    (recordFieldToFilter) => recordFieldToFilter.isVisible === true,
  );

  const { activeFieldMetadataItems } = useActiveFieldMetadataItems({
    objectMetadataItem,
  });

  const availableFieldMetadataItemsToShow = activeFieldMetadataItems
    .filter(
      (fieldMetadataItemToFilter) =>
        !isDefined(
          findCanonicalRecordField({
            recordFields: visibleRecordFields,
            fieldMetadataItemId: fieldMetadataItemToFilter.id,
          }),
        ),
    )
    .toSorted(sortByProperty('label'));

  const { getIcon } = useIcons();

  return (
    <>
      <DropdownMenuItemsContainer hasMaxHeight>
        {availableFieldMetadataItemsToShow.length > 0 &&
          availableFieldMetadataItemsToShow.map((fieldMetadataItem) => {
            return (
              <ListItem
                key={fieldMetadataItem.id}
                startIcon={
                  <ApplicationStackIcon
                    Icon={getIcon(fieldMetadataItem.icon)}
                    applicationId={fieldMetadataItem.applicationId}
                  />
                }
                actions={
                  <LightIconButton
                    aria-label={t`Show field`}
                    onClick={() =>
                      handleChangeFieldVisibility({
                        fieldMetadataId: fieldMetadataItem.id,
                        isVisible: true,
                      })
                    }
                  >
                    <IconEye />
                  </LightIconButton>
                }
              >
                {fieldMetadataItem.label}
              </ListItem>
            );
          })}
      </DropdownMenuItemsContainer>
    </>
  );
};
