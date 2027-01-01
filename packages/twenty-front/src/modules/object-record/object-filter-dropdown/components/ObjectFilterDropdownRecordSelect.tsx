import { ObjectFilterDropdownRelationSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownRelationSelect';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { getRelationObjectMetadataNameSingular } from '@/object-metadata/utils/formatFieldMetadataItemsAsFilterDefinitions';
import { getFieldMetadataItemById } from '@/object-metadata/utils/getFieldMetadataItemById';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { useObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useObjectFilterDropdownFilterValue';
import { fieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemUsedInDropdownComponentSelector';
import { relationTargetFieldMetadataIdUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/relationTargetFieldMetadataIdUsedInDropdownComponentState';
import { selectedOperandInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/selectedOperandInDropdownComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { type RelationFilterValue } from '@/object-record/record-filter/types/RelationFilterValue';
import {
  arrayOfUuidOrVariableSchema,
  isDefined,
  jsonRelationFilterValueSchema,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const EMPTY_FILTER_VALUE: string = JSON.stringify({
  isCurrentWorkspaceMemberSelected: false,
  selectedRecordIds: [],
} satisfies Pick<
  RelationFilterValue,
  'isCurrentWorkspaceMemberSelected' | 'selectedRecordIds'
>);

export const MAX_RECORDS_TO_DISPLAY = 3;

type ObjectFilterDropdownRecordSelectProps = {
  recordFilterId?: string;
};

type ObjectFilterDropdownRecordSelectContentProps = {
  objectNameSingular: string;
  recordFilterId?: string;
};

// Owns the record-picker hooks. Rendered only once an object to pick from has
// been resolved, so its hooks always run in the same order.
const ObjectFilterDropdownRecordSelectContent = ({
  objectNameSingular,
  recordFilterId,
}: ObjectFilterDropdownRecordSelectContentProps) => {
  const fieldMetadataItemUsedInFilterDropdown = useAtomComponentSelectorValue(
    fieldMetadataItemUsedInDropdownComponentSelector,
  );

  const allowRequestsToTwentyIcons = useAtomStateValue(
    allowRequestsToTwentyIconsState,
  );

  const { objectFilterDropdownFilterValue } =
    useObjectFilterDropdownFilterValue();

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const selectedOperandInDropdown = useAtomComponentStateValue(
    selectedOperandInDropdownComponentState,
  );

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const { isCurrentWorkspaceMemberSelected } = jsonRelationFilterValueSchema
    .catch({
      isCurrentWorkspaceMemberSelected: false,
      selectedRecordIds: arrayOfUuidOrVariableSchema.parse(
        objectFilterDropdownFilterValue,
      ),
    })
    .parse(objectFilterDropdownFilterValue);

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const objectLabelPlural = objectMetadataItem?.labelPlural;

  const firstSimpleRecordFilterForFieldMetadataItemUsedInDropdown =
    currentRecordFilters.find(
      (filter) =>
        filter.fieldMetadataId === fieldMetadataItemUsedInFilterDropdown?.id &&
        !isDefined(filter.recordFilterGroupId),
    );

  const recordFilterPassedInProps = currentRecordFilters.find(
    (filter) => filter.id === recordFilterId,
  );

  const recordFilterUsedInDropdown = isDefined(recordFilterId)
    ? recordFilterPassedInProps
    : firstSimpleRecordFilterForFieldMetadataItemUsedInDropdown;

  const { selectedRecordIds } = jsonRelationFilterValueSchema
    .catch({
      isCurrentWorkspaceMemberSelected: false,
      selectedRecordIds: arrayOfUuidOrVariableSchema.parse(
        recordFilterUsedInDropdown?.value,
      ),
    })
    .parse(recordFilterUsedInDropdown?.value);

  const handleChange = (filterValue: string, displayValue: string) => {
    if (isDefined(selectedOperandInDropdown)) {
      applyObjectFilterDropdownFilterValue(filterValue, displayValue);
    }
  };

  return (
    <ObjectFilterDropdownRelationSelect
      objectNameSingular={objectNameSingular}
      targetObjectLabelPlural={objectLabelPlural}
      isCurrentWorkspaceMemberSelected={
        isCurrentWorkspaceMemberSelected ?? false
      }
      selectedRecordIds={selectedRecordIds}
      allowRequestsToTwentyIcons={allowRequestsToTwentyIcons}
      getSelectedItemCountLabel={(count) =>
        `${count} ${objectLabelPlural.toLowerCase()}`
      }
      onChange={handleChange}
    />
  );
};

export const ObjectFilterDropdownRecordSelect = ({
  recordFilterId,
}: ObjectFilterDropdownRecordSelectProps) => {
  const fieldMetadataItemUsedInFilterDropdown = useAtomComponentSelectorValue(
    fieldMetadataItemUsedInDropdownComponentSelector,
  );

  const relationTargetFieldMetadataIdUsedInDropdown =
    useAtomComponentStateValue(
      relationTargetFieldMetadataIdUsedInDropdownComponentState,
    );

  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  if (!isDefined(fieldMetadataItemUsedInFilterDropdown)) {
    throw new Error(
      doNotTranslate('fieldMetadataItemUsedInFilterDropdown is not defined'),
    );
  }

  // Nested relation filters pick records from the leaf relation's target object
  // (company → accountOwner ⇒ WorkspaceMember); direct filters use the source.
  const relationTargetFieldMetadataItem = isDefined(
    relationTargetFieldMetadataIdUsedInDropdown,
  )
    ? getFieldMetadataItemById({
        fieldMetadataId: relationTargetFieldMetadataIdUsedInDropdown,
        objectMetadataItems,
      }).fieldMetadataItem
    : undefined;

  const effectiveFieldMetadataItem = isDefined(
    relationTargetFieldMetadataIdUsedInDropdown,
  )
    ? relationTargetFieldMetadataItem
    : fieldMetadataItemUsedInFilterDropdown;

  const objectNameSingular = isDefined(effectiveFieldMetadataItem)
    ? getRelationObjectMetadataNameSingular({
        field: effectiveFieldMetadataItem,
      })
    : undefined;

  // A stale filter whose relation-target field was deleted can't resolve an
  // object to pick records from — render nothing rather than crash.
  if (!isDefined(objectNameSingular)) {
    return null;
  }

  return (
    <ObjectFilterDropdownRecordSelectContent
      objectNameSingular={objectNameSingular}
      recordFilterId={recordFilterId}
    />
  );
};
