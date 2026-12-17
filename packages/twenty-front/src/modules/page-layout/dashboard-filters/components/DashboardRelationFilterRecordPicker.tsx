import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { buildRelationFilterJsonValue } from '@/object-record/record-filter/utils/buildRelationFilterJsonValue';
import { getRelationFilterSelectedItemIds } from '@/object-record/record-filter/utils/getRelationFilterSelectedItemIds';
import { getRelationFilterValueFromSelectedItemIds } from '@/object-record/record-filter/utils/getRelationFilterValueFromSelectedItemIds';
import { parseRelationFilterValue } from '@/object-record/record-filter/utils/parseRelationFilterValue';
import { useRecordsForSelect } from '@/object-record/select/hooks/useRecordsForSelect';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconUserCircle } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { normalizeSearchText } from 'twenty-ui/utilities';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
} from '~/generated-metadata/graphql';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const RECORDS_TO_SELECT_LIMIT = 10;

type DashboardRelationFilterRecordPickerProps = {
  relationFilter: Pick<PageLayoutFilter, 'id' | 'label'>;
  filterValue: PageLayoutFilterDefaultValue;
  targetObjectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelPlural'
  >;
};

export const DashboardRelationFilterRecordPicker = ({
  relationFilter,
  filterValue,
  targetObjectMetadataItem,
}: DashboardRelationFilterRecordPickerProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const allowRequestsToTwentyIcons = useAtomStateValue(
    allowRequestsToTwentyIconsState,
  );
  const [searchFilter, setSearchFilter] = useState('');

  const relationFilterValue = parseRelationFilterValue(filterValue.value);

  const { loading, selectedRecords, filteredSelectedRecords, recordsToSelect } =
    useRecordsForSelect({
      searchFilterText: searchFilter,
      selectedIds: relationFilterValue.selectedRecordIds,
      objectNameSingular: targetObjectMetadataItem.nameSingular,
      limit: RECORDS_TO_SELECT_LIMIT,
      allowRequestsToTwentyIcons,
    });

  const isMeVisible =
    targetObjectMetadataItem.nameSingular ===
      StandardObjectNameSingular.WorkspaceMember &&
    normalizeSearchText(t`Me`).includes(normalizeSearchText(searchFilter));
  const isUnknownRecordVisible =
    !loading &&
    normalizeSearchText(t`Unknown record`).includes(
      normalizeSearchText(searchFilter),
    );
  const unknownRecordIds = isUnknownRecordVisible
    ? relationFilterValue.selectedRecordIds.filter(
        (selectedRecordId) =>
          !selectedRecords.some(({ id }) => id === selectedRecordId),
      )
    : [];
  const records = [...filteredSelectedRecords, ...recordsToSelect];
  const hasNoResults =
    !loading &&
    !isMeVisible &&
    !isNonEmptyArray(unknownRecordIds) &&
    !isNonEmptyArray(records);

  const handleSelectedItemIdsChange = (selectedItemIds: string[]) => {
    setDashboardFilterValue({
      filterId: relationFilter.id,
      value: {
        operand: filterValue.operand,
        value: buildRelationFilterJsonValue(
          getRelationFilterValueFromSelectedItemIds(selectedItemIds),
        ),
      },
    });
  };

  const targetObjectLabelPlural = targetObjectMetadataItem.labelPlural;

  return (
    <>
      <Dropdown.Separator />
      <Dropdown.Search
        autoFocus
        value={searchFilter}
        onValueChange={setSearchFilter}
        placeholder={t`Search`}
        aria-label={t`Search ${targetObjectLabelPlural}`}
      />
      <Dropdown.Separator />
      <Dropdown.Section scrollable>
        <Dropdown.SelectionGroup
          multiple
          aria-label={relationFilter.label}
          value={getRelationFilterSelectedItemIds(relationFilterValue)}
          onValueChange={handleSelectedItemIdsChange}
        >
          {isMeVisible && (
            <Dropdown.OptionItem
              value={CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID}
              startIcon={<SelectOptionIcon Icon={IconUserCircle} />}
            >
              {t`Me`}
            </Dropdown.OptionItem>
          )}
          {unknownRecordIds.map((unknownRecordId) => (
            <Dropdown.OptionItem
              key={unknownRecordId}
              value={unknownRecordId}
              startIcon={
                <Avatar
                  colorSeed={unknownRecordId}
                  name={t`Unknown record`}
                  size="md"
                />
              }
            >
              {t`Unknown record`}
            </Dropdown.OptionItem>
          ))}
          {records.map((record) => (
            <Dropdown.OptionItem
              key={record.id}
              value={record.id}
              startIcon={
                <Avatar
                  src={getAbsoluteImageUrl(record.avatarUrl)}
                  colorSeed={record.id}
                  name={record.name}
                  size="md"
                  shape={record.avatarShape}
                />
              }
            >
              {record.name}
            </Dropdown.OptionItem>
          ))}
        </Dropdown.SelectionGroup>
        {hasNoResults && <Dropdown.Empty>{t`No results`}</Dropdown.Empty>}
        {loading && <Dropdown.Loading>{t`Loading...`}</Dropdown.Loading>}
      </Dropdown.Section>
    </>
  );
};
