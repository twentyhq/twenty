import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CommandMenuItemDropdownTrigger } from '@/command-menu/components/CommandMenuItemDropdownTrigger';
import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { TabSettingsPlacementSection } from '@/side-panel/pages/page-layout/components/TabSettingsPlacementSection';
import { WidgetVisibilitySettingItem } from '@/side-panel/pages/page-layout/components/WidgetVisibilitySettingItem';
import { WidgetVisibilityOptionsList } from '@/side-panel/pages/page-layout/components/dropdown-content/WidgetVisibilityOptionsList';
import { TAB_SETTINGS_SELECTABLE_ITEM_IDS } from '@/side-panel/pages/page-layout/constants/settings/TabSettingsSelectableItemIds';
import { useTranslatedVisibilityLabel } from '@/side-panel/pages/page-layout/hooks/useTranslatedVisibilityLabel';
import { getTabSettingsPlacementItems } from '@/side-panel/pages/page-layout/utils/getTabSettingsPlacementItems';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useLingui } from '@lingui/react/macro';
import { IconEyeX, IconRefreshDot, IconTrash } from 'twenty-ui/icon';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const RESET_TAB_TO_DEFAULT_MODAL_ID =
  'reset-single-widget-tab-to-default-modal';
const RESET_TAB_TO_DEFAULT_MENU_ITEM_ID =
  'reset-single-widget-tab-to-default-menu-item';

type SingleWidgetTabSettingsContentProps = {
  pageLayoutId: string;
  singleWidget: PageLayoutWidget;
  tabConditionalAvailability: PageLayoutTab['conditionalAvailability'];
  canSetAsPinned: boolean;
  canUnpin: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  isResetToDefaultDisabled: boolean;
  canDelete: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onSetAsPinned: () => void;
  onUnpin: () => void;
  onResetToDefault: () => void;
  onDelete: () => void;
};

export const SingleWidgetTabSettingsContent = ({
  pageLayoutId,
  singleWidget,
  tabConditionalAvailability,
  canSetAsPinned,
  canUnpin,
  canMoveLeft,
  canMoveRight,
  isResetToDefaultDisabled,
  canDelete,
  onMoveLeft,
  onMoveRight,
  onSetAsPinned,
  onUnpin,
  onResetToDefault,
  onDelete,
}: SingleWidgetTabSettingsContentProps) => {
  const { t } = useLingui();
  const { openDialog } = useDialog();
  const { openDropdown } = useOpenDropdown();

  const visibilityLabel = useTranslatedVisibilityLabel(singleWidget);

  const isWidgetConditionalAvailabilityEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED,
  );

  const handleResetToDefault = () => {
    if (isResetToDefaultDisabled) {
      return;
    }
    openDialog(RESET_TAB_TO_DEFAULT_MODAL_ID);
  };

  const placementItems = getTabSettingsPlacementItems({
    canSetAsPinned,
    canUnpin,
    canMoveLeft,
    canMoveRight,
    onSetAsPinned,
    onUnpin,
    onMoveLeft,
    onMoveRight,
  });

  const selectableItemIds = [
    ...placementItems.map((item) => item.id),
    TAB_SETTINGS_SELECTABLE_ITEM_IDS.VISIBILITY_RESTRICTION,
    TAB_SETTINGS_SELECTABLE_ITEM_IDS.RESET_TO_DEFAULT,
    ...(canDelete ? [TAB_SETTINGS_SELECTABLE_ITEM_IDS.DELETE] : []),
  ];

  return (
    <>
      <SidePanelList selectableItemIds={selectableItemIds}>
        <TabSettingsPlacementSection items={placementItems} />
        <SidePanelGroup heading={t`Manage`}>
          {isWidgetConditionalAvailabilityEnabled && (
            <WidgetVisibilitySettingItem
              itemId={TAB_SETTINGS_SELECTABLE_ITEM_IDS.VISIBILITY_RESTRICTION}
              conditionalAvailability={tabConditionalAvailability}
            />
          )}
          {!isWidgetConditionalAvailabilityEnabled && (
            <SelectableListItem
              itemId={TAB_SETTINGS_SELECTABLE_ITEM_IDS.VISIBILITY_RESTRICTION}
              onEnter={() =>
                openDropdown({
                  dropdownComponentInstanceIdFromProps:
                    TAB_SETTINGS_SELECTABLE_ITEM_IDS.VISIBILITY_RESTRICTION,
                })
              }
            >
              <DropdownRoot
                dropdownId={
                  TAB_SETTINGS_SELECTABLE_ITEM_IDS.VISIBILITY_RESTRICTION
                }
                type="picker"
              >
                <CommandMenuItemDropdownTrigger
                  id={TAB_SETTINGS_SELECTABLE_ITEM_IDS.VISIBILITY_RESTRICTION}
                  label={t`Visibility restriction`}
                  Icon={IconEyeX}
                  description={visibilityLabel}
                  contextualTextPosition="right"
                />
                <DropdownContent
                  side="bottom"
                  align="end"
                  collisionPadding={{ left: 0, right: 0 }}
                >
                  <WidgetVisibilityOptionsList
                    pageLayoutId={pageLayoutId}
                    widget={singleWidget}
                  />
                </DropdownContent>
              </DropdownRoot>
            </SelectableListItem>
          )}
          <Tooltip
            delay={TooltipDelay.mediumDelay}
            content={t`No default configuration available for this tab`}
            side="bottom"
            disabled={!isResetToDefaultDisabled}
          >
            <div id={RESET_TAB_TO_DEFAULT_MENU_ITEM_ID}>
              <SelectableListItem
                itemId={TAB_SETTINGS_SELECTABLE_ITEM_IDS.RESET_TO_DEFAULT}
                onEnter={handleResetToDefault}
              >
                <CommandMenuItem
                  id={TAB_SETTINGS_SELECTABLE_ITEM_IDS.RESET_TO_DEFAULT}
                  Icon={IconRefreshDot}
                  label={t`Reset to default`}
                  onClick={handleResetToDefault}
                  disabled={isResetToDefaultDisabled}
                />
              </SelectableListItem>
            </div>
          </Tooltip>

          {canDelete && (
            <SelectableListItem
              itemId={TAB_SETTINGS_SELECTABLE_ITEM_IDS.DELETE}
              onEnter={onDelete}
            >
              <CommandMenuItem
                id={TAB_SETTINGS_SELECTABLE_ITEM_IDS.DELETE}
                Icon={IconTrash}
                label={t`Delete`}
                onClick={onDelete}
              />
            </SelectableListItem>
          )}
        </SidePanelGroup>
      </SidePanelList>
      <ConfirmationDialog
        dialogId={RESET_TAB_TO_DEFAULT_MODAL_ID}
        title={t`Reset to default`}
        subtitle={t`This will cancel all modifications done on the tab and its widgets. Edit mode will be canceled and the page will refresh. This action cannot be undone.`}
        onConfirmClick={onResetToDefault}
        confirmButtonText={t`Reset`}
        confirmButtonColor="danger"
      />
    </>
  );
};
