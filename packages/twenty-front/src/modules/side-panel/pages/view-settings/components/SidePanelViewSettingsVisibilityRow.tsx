import { useLingui } from '@lingui/react/macro';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconEye, IconLock, IconUsers } from 'twenty-ui/icon';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { type View } from '@/views/types/View';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';

type SidePanelViewSettingsVisibilityRowProps = {
  view: Pick<View, 'id' | 'isPrivate'>;
};

export const SidePanelViewSettingsVisibilityRow = ({
  view,
}: SidePanelViewSettingsVisibilityRowProps) => {
  const { t } = useLingui();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const dropdownId = `view-settings-${recordIndexId}-access`;
  const { closeDropdown } = useCloseDropdown();
  const { setViewDraftSettings } = useUpdateViewDraft();

  const handleChange = (isPrivate: boolean) => {
    setViewDraftSettings({ viewId: view.id, settings: { isPrivate } });
    closeDropdown(dropdownId);
  };

  return (
    <Dropdown
      dropdownId={dropdownId}
      dropdownPlacement="bottom-start"
      clickableComponentWidth="100%"
      clickableComponentRole="presentation"
      clickableComponent={
        <ListItemButton
          startIcon={<IconEye />}
          description={view.isPrivate ? t`Private` : t`Workspace`}
          descriptionPlacement="end"
          hasSubmenu
        >
          {t`Visibility`}
        </ListItemButton>
      }
      dropdownComponents={
        <LegacyDropdownContent
          widthInPixels={GenericDropdownContentWidth.Large}
        >
          <DropdownMenuItemsContainer>
            <ListItemButton
              startIcon={<IconUsers />}
              selected={!view.isPrivate}
              indicator="check"
              description={t`Everyone`}
              onClick={() => handleChange(false)}
            >
              {t`Workspace`}
            </ListItemButton>
            <ListItemButton
              startIcon={<IconLock />}
              selected={view.isPrivate}
              indicator="check"
              description={t`Only you`}
              onClick={() => handleChange(true)}
            >
              {t`Private`}
            </ListItemButton>
          </DropdownMenuItemsContainer>
        </LegacyDropdownContent>
      }
    />
  );
};
