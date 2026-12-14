import {
  LinkActivitiesDropdownContent,
  type LinkActivitiesDropdownContentProps,
} from '@/activities/components/LinkActivitiesDropdownContent';
import { useActivityLinkConfig } from '@/activities/hooks/useActivityLinkConfig';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useTargetRecord } from '@/ui/layout/contexts/useTargetRecord';
import { type ReactElement } from 'react';
import { type StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';

type LinkActivitiesDropdownProps<
  TActivity extends { id: string },
  TSearchData,
> = LinkActivitiesDropdownContentProps<TActivity, TSearchData> & {
  activityObjectNameSingular:
    | StandardObjectNameSingular.MessageThread
    | StandardObjectNameSingular.CalendarEvent;
  dropdownIdPrefix: string;
  ariaLabel: string;
  trigger: ReactElement;
};

export const LinkActivitiesDropdown = <
  TActivity extends { id: string },
  TSearchData,
>({
  activityObjectNameSingular,
  dropdownIdPrefix,
  ariaLabel,
  trigger,
  searchQuery,
  getSearchResults,
  timelineQueries,
  getOption,
  labels,
}: LinkActivitiesDropdownProps<TActivity, TSearchData>) => {
  const targetRecord = useTargetRecord();
  const dropdownId = usePanePageScopedId(
    `${dropdownIdPrefix}-${targetRecord.id}`,
  );
  const activityLinkConfig = useActivityLinkConfig({
    targetRecord,
    activityObjectNameSingular,
  });

  if (!isDefined(activityLinkConfig)) {
    return null;
  }

  return (
    <DropdownRoot dropdownId={dropdownId} type="picker" multiple>
      <Dropdown.Trigger render={trigger} />
      <DropdownContent
        width={GenericDropdownContentWidth.ExtraLarge}
        align="end"
        aria-label={ariaLabel}
      >
        <LinkActivitiesDropdownContent
          targetRecord={targetRecord}
          activityLinkConfig={activityLinkConfig}
          searchQuery={searchQuery}
          getSearchResults={getSearchResults}
          timelineQueries={timelineQueries}
          getOption={getOption}
          labels={labels}
        />
      </DropdownContent>
    </DropdownRoot>
  );
};
