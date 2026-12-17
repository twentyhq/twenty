import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { useConditionalAvailabilityRuleSummary } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityRuleSummary';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { useSidePanelSubPageHistory } from '@/side-panel/hooks/useSidePanelSubPageHistory';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { SidePanelSubPages } from '@/side-panel/types/SidePanelSubPages';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconEye, IconEyeX } from 'twenty-ui/icon';

type WidgetVisibilitySettingItemProps = {
  itemId: string;
  conditionalAvailability: PageLayoutWidget['conditionalAvailability'];
};

export const WidgetVisibilitySettingItem = ({
  itemId,
  conditionalAvailability,
}: WidgetVisibilitySettingItemProps) => {
  const { t } = useLingui();
  const { navigateToSidePanelSubPage } = useSidePanelSubPageHistory();

  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const conditionalAvailabilityRuleSummary =
    useConditionalAvailabilityRuleSummary({
      conditionalAvailability,
      objectMetadataId: pageLayoutDraft.objectMetadataId,
    });

  const hasConditionalAvailability = isDefined(conditionalAvailability);

  const handleClick = () => {
    navigateToSidePanelSubPage(SidePanelSubPages.PageLayoutWidgetVisibility);
  };

  return (
    <SelectableListItem itemId={itemId} onEnter={handleClick}>
      <CommandMenuItem
        id={itemId}
        label={t`Visibility`}
        Icon={hasConditionalAvailability ? IconEyeX : IconEye}
        hasSubMenu
        onClick={handleClick}
        description={conditionalAvailabilityRuleSummary ?? t`Everyone`}
        contextualTextPosition="right"
      />
    </SelectableListItem>
  );
};
