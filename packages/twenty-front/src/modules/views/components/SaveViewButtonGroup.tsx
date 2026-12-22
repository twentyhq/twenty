import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconChevronDown, IconCopyPlus, IconPencil } from 'twenty-ui/icon';
import { Button, ButtonGroup } from 'twenty-ui/primitives/input';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { UPDATE_VIEW_BUTTON_DROPDOWN_ID } from '@/views/constants/UpdateViewButtonDropdownId';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { useGetViewCapabilities } from '@/views/hooks/useGetViewCapabilities';
import { useSaveCurrentViewFiltersAndSorts } from '@/views/hooks/useSaveCurrentViewFiltersAndSorts';
import { ViewKey } from '@/views/types/ViewKey';
import { useOpenViewSettings } from '@/views/view-settings/hooks/useOpenViewSettings';

export const SaveViewButtonGroup = () => {
  const { t } = useLingui();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();
  const { getViewCapabilities } = useGetViewCapabilities();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const {
    saveCurrentViewFilterAndSorts,
    saveCurrentViewAsNewView,
    editCurrentViewWithFiltersAndSorts,
  } = useSaveCurrentViewFiltersAndSorts();
  const { openViewSettings } = useOpenViewSettings();
  const [isSavingAsNewView, setIsSavingAsNewView] = useState(false);

  if (!isDefined(currentView)) {
    return null;
  }

  const { canEdit, editSurface } = getViewCapabilities(currentView);
  const isEditedInLayoutCustomization = editSurface === 'layoutCustomization';
  const canEditFilters = canEdit && currentView.key !== ViewKey.INDEX;
  const canSaveToView =
    canEditFilters &&
    (!isEditedInLayoutCustomization || isLayoutCustomizationModeEnabled);

  const handleSaveAsNewViewClick = async () => {
    setIsSavingAsNewView(true);

    try {
      await saveCurrentViewAsNewView();
    } finally {
      setIsSavingAsNewView(false);
    }
  };

  const saveButton = canSaveToView ? (
    <Button onClick={saveCurrentViewFilterAndSorts}>
      {isEditedInLayoutCustomization ? t`Save to view` : t`Save view`}
    </Button>
  ) : (
    <Button onClick={handleSaveAsNewViewClick} disabled={isSavingAsNewView}>
      {t`Save as new view`}
    </Button>
  );

  return (
    <ButtonGroup size="sm" variant="solid" color="accent">
      {saveButton}
      {canEditFilters && !isLayoutCustomizationModeEnabled && (
        <DropdownRoot
          dropdownId={`${UPDATE_VIEW_BUTTON_DROPDOWN_ID}-${recordIndexId}`}
          type="menu"
        >
          <Dropdown.Trigger
            render={
              <IconButton aria-label={t`Save options`}>
                <IconChevronDown />
              </IconButton>
            }
          />
          <DropdownContent align="end">
            <Dropdown.Section>
              {canSaveToView && (
                <Dropdown.ActionItem
                  onClick={handleSaveAsNewViewClick}
                  disabled={isSavingAsNewView}
                  startIcon={<IconCopyPlus />}
                >{t`Save as new view`}</Dropdown.ActionItem>
              )}
              <Dropdown.ActionItem
                onClick={
                  isEditedInLayoutCustomization
                    ? editCurrentViewWithFiltersAndSorts
                    : () => openViewSettings(currentView.id)
                }
                startIcon={<IconPencil />}
              >{t`Edit view`}</Dropdown.ActionItem>
            </Dropdown.Section>
          </DropdownContent>
        </DropdownRoot>
      )}
    </ButtonGroup>
  );
};
