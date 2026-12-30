import { ACTOR_SOURCE_FILTER_OPTIONS } from '@/object-record/object-filter-dropdown/constants/ActorSourceFilterOptions';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { getActorSourceFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getActorSourceFilterDisplayValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isNonEmptyArray, parseJson } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { z } from 'zod';

export const EMPTY_FILTER_VALUE = '[]';

export const ObjectFilterDropdownSourceSelect = () => {
  const { t } = useLingui();

  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const selectedSources = isNonEmptyString(
    objectFilterDropdownCurrentRecordFilter?.value,
  )
    ? (z
        .array(z.string())
        .safeParse(parseJson(objectFilterDropdownCurrentRecordFilter.value))
        .data ?? [])
    : [];

  const handleSelectedSourcesChange = (newSelectedSources: string[]) => {
    const selectedSourceNames = ACTOR_SOURCE_FILTER_OPTIONS.filter((option) =>
      newSelectedSources.includes(option.id),
    ).map((option) => option.name);

    applyObjectFilterDropdownFilterValue(
      isNonEmptyArray(newSelectedSources)
        ? JSON.stringify(newSelectedSources)
        : EMPTY_FILTER_VALUE,
      getActorSourceFilterDisplayValue(selectedSourceNames),
    );
  };

  return (
    <Dropdown.Section scrollable>
      <Dropdown.SelectionGroup
        multiple
        aria-label={t`Sources`}
        value={selectedSources}
        onValueChange={handleSelectedSourcesChange}
      >
        {ACTOR_SOURCE_FILTER_OPTIONS.map((option) => {
          const label = t(option.label);

          return (
            <Dropdown.OptionItem
              key={option.id}
              value={option.id}
              startIcon={
                <Avatar colorSeed={option.id} name={label} size="md" />
              }
            >
              {label}
            </Dropdown.OptionItem>
          );
        })}
      </Dropdown.SelectionGroup>
    </Dropdown.Section>
  );
};
