import { ConditionalAvailabilityVisibilitySettings } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityVisibilitySettings';
import { useConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityFilterFields';
import { useUpdatePageLayoutTab } from '@/page-layout/hooks/useUpdatePageLayoutTab';
import { useUpdatePageLayoutWidget } from '@/page-layout/hooks/useUpdatePageLayoutWidget';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { getWidgetConditionalAvailabilityUpdate } from '@/side-panel/pages/page-layout/utils/getWidgetConditionalAvailabilityUpdate';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { assertUnreachable } from 'twenty-shared/utils';

type WidgetVisibilitySettingsProps = {
  pageLayoutId: string;
  target:
    | Pick<PageLayoutTab, 'id' | 'conditionalAvailability'>
    | Pick<PageLayoutWidget, 'id' | 'conditionalAvailability'>;
  metadataName: Extract<
    ConditionalEvaluationMetadataName,
    'pageLayoutTab' | 'pageLayoutWidget'
  >;
};

export const WidgetVisibilitySettings = ({
  pageLayoutId,
  target,
  metadataName,
}: WidgetVisibilitySettingsProps) => {
  const { updatePageLayoutTab } = useUpdatePageLayoutTab(pageLayoutId);
  const { updatePageLayoutWidget } = useUpdatePageLayoutWidget(pageLayoutId);
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const filterFields = useConditionalAvailabilityFilterFields({
    objectMetadataId: pageLayoutDraft.objectMetadataId,
  });

  const updateConditionalAvailability = (
    conditionalAvailability: ConditionalEvaluationNode | null,
  ) => {
    switch (metadataName) {
      case 'pageLayoutTab':
        updatePageLayoutTab(target.id, { conditionalAvailability });
        return;
      case 'pageLayoutWidget':
        updatePageLayoutWidget(
          target.id,
          getWidgetConditionalAvailabilityUpdate({ conditionalAvailability }),
        );
        return;
      default:
        assertUnreachable(metadataName);
    }
  };

  return (
    <ConditionalAvailabilityVisibilitySettings
      instanceId={target.id}
      conditionalAvailability={target.conditionalAvailability}
      filterFields={filterFields}
      onConditionalAvailabilityChange={updateConditionalAvailability}
    />
  );
};
