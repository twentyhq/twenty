import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { IconCheck } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { LayoutCustomizationBarMenuDropdown } from '@/layout-customization/components/LayoutCustomizationBarMenuDropdown';
import { LayoutCustomizationBarResetConfirmationModal } from '@/layout-customization/components/LayoutCustomizationBarResetConfirmationModal';
import { useCancelLayoutCustomization } from '@/layout-customization/hooks/useCancelLayoutCustomization';
import { useIsLayoutCustomizationDirty } from '@/layout-customization/hooks/useIsLayoutCustomizationDirty';
import { useLayoutCustomizationRecordPageObject } from '@/layout-customization/hooks/useLayoutCustomizationRecordPageObject';
import { useSaveLayoutCustomization } from '@/layout-customization/hooks/useSaveLayoutCustomization';
import { isLayoutCustomizationSavingState } from '@/layout-customization/states/isLayoutCustomizationSavingState';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledActions = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
  margin-left: ${themeCssVariables.spacing[1]};
`;

const StyledSeparator = styled.div`
  background: currentColor;
  height: ${themeCssVariables.spacing[4]};
  opacity: 0.3;
  width: 1px;
`;

export const LayoutCustomizationBarActions = () => {
  const { save } = useSaveLayoutCustomization();
  const isLayoutCustomizationSaving = useAtomStateValue(
    isLayoutCustomizationSavingState,
  );
  const { cancel } = useCancelLayoutCustomization();
  const { isDirty } = useIsLayoutCustomizationDirty();
  const { currentPageLayoutId, recordPageLayoutObject } =
    useLayoutCustomizationRecordPageObject();

  return (
    <StyledActions>
      {isDefined(recordPageLayoutObject) && (
        <>
          <LayoutCustomizationBarMenuDropdown />
          <StyledSeparator />
        </>
      )}
      <SaveAndCancelButtons
        onSave={save}
        onCancel={cancel}
        isSaveDisabled={!isDirty || isLayoutCustomizationSaving}
        isCancelDisabled={isLayoutCustomizationSaving}
        isLoading={isLayoutCustomizationSaving}
        color="inherit"
        saveIcon={IconCheck}
      />
      {isDefined(recordPageLayoutObject) && isDefined(currentPageLayoutId) && (
        <LayoutCustomizationBarResetConfirmationModal
          pageLayoutId={currentPageLayoutId}
        />
      )}
    </StyledActions>
  );
};
