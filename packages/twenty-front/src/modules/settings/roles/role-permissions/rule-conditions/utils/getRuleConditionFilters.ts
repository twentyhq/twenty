/* @license Enterprise */

import {
  flattenRowLevelPermissionRuleManifests,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getPredicateFromManifest } from '@/settings/roles/role-permissions/rule-conditions/utils/getPredicateFromManifest';
import {
  convertPredicateGroupManifestToRecordFilterGroup,
  convertPredicateToRecordFilter,
} from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';

export const getRuleConditionFilters = ({
  rule,
  objectUniversalIdentifier,
  fieldMetadataIdByUniversalIdentifier,
  filterableFieldMetadataItems,
}: {
  rule: RowLevelRecordsPermissionsManifest | undefined;
  objectUniversalIdentifier: string;
  fieldMetadataIdByUniversalIdentifier: Map<string, string>;
  filterableFieldMetadataItems: FieldMetadataItem[];
}): {
  recordFilters: RecordFilter[];
  recordFilterGroups: RecordFilterGroup[];
} => {
  if (!isDefined(rule)) {
    return { recordFilters: [], recordFilterGroups: [] };
  }

  const { predicates, predicateGroups } =
    flattenRowLevelPermissionRuleManifests({
      rules: [{ ...rule, objectUniversalIdentifier }],
    });

  const recordFilters = predicates
    .filter(
      ({ relationFieldUniversalIdentifier }) =>
        !isDefined(relationFieldUniversalIdentifier),
    )
    .map((predicateManifest) => {
      const predicate = getPredicateFromManifest({
        predicateManifest,
        fieldMetadataIdByUniversalIdentifier,
      });

      return convertPredicateToRecordFilter(
        predicate,
        filterableFieldMetadataItems.find(
          ({ id }) => id === predicate.fieldMetadataId,
        ),
      );
    })
    .filter(isDefined);

  return {
    recordFilters,
    recordFilterGroups: predicateGroups.map(
      convertPredicateGroupManifestToRecordFilterGroup,
    ),
  };
};
