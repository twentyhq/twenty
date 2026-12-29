import { hasRecordGroupsComponentSelector } from '@/object-record/record-group/states/selectors/hasRecordGroupsComponentSelector';
import { isRecordGroupTabsDisplayedComponentSelector } from '@/object-record/record-group/states/selectors/isRecordGroupTabsDisplayedComponentSelector';
import { visibleRecordGroupIdsComponentFamilySelector } from '@/object-record/record-group/states/selectors/visibleRecordGroupIdsComponentFamilySelector';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { recordIndexDisplayedRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexDisplayedRecordIdsComponentSelector';
import { isRecordListGroupSectionToggledComponentState } from '@/object-record/record-list/states/isRecordListGroupSectionToggledComponentState';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { ViewType } from '@/views/types/ViewType';

export const recordListNavigableRecordIdsComponentSelector =
  createAtomComponentSelector<string[]>({
    key: 'recordListNavigableRecordIdsComponentSelector',
    componentInstanceContext: ViewComponentInstanceContext,
    get:
      ({ instanceId }) =>
      ({ get }) => {
        const areRecordGroupsDisplayedAsSections =
          get(hasRecordGroupsComponentSelector, { instanceId }) &&
          !get(isRecordGroupTabsDisplayedComponentSelector, { instanceId });

        if (!areRecordGroupsDisplayedAsSections) {
          return get(recordIndexDisplayedRecordIdsComponentSelector, {
            instanceId,
          });
        }

        return get(visibleRecordGroupIdsComponentFamilySelector, {
          instanceId,
          familyKey: ViewType.LIST,
        })
          .filter((recordGroupId) =>
            get(isRecordListGroupSectionToggledComponentState, {
              instanceId,
              familyKey: recordGroupId,
            }),
          )
          .flatMap((recordGroupId) =>
            get(recordIndexRecordIdsByGroupComponentFamilyState, {
              instanceId,
              familyKey: recordGroupId,
            }),
          );
      },
  });
