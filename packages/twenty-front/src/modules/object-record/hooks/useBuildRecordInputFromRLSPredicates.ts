/* @license Enterprise */

import { doNotTranslate } from 'twenty-shared/i18n';
import {
  RowLevelPermissionPredicateOperand,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { findSingleCreateRowLevelPermissionRule } from '@/object-metadata/utils/findSingleCreateRowLevelPermissionRule';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { buildRelationFilterJsonValue } from '@/object-record/record-filter/utils/buildRelationFilterJsonValue';
import { buildRecordInputFromFilter } from '@/object-record/record-table/utils/buildRecordInputFromFilter';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { convertPredicateToRecordFilter } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useBuildRecordInputFromRLSPredicates = ({
  objectMetadataItem: defaultObjectMetadataItem,
}: {
  objectMetadataItem?: EnrichedObjectMetadataItem;
} = {}) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const { userTimezone } = useUserTimezone();
  const { objectMetadataItem: workspaceMemberMetadata } = useObjectMetadataItem(
    {
      objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    },
  );
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();

  const buildRecordInputFromRLSPredicates = ({
    objectMetadataItem = defaultObjectMetadataItem,
  }: {
    objectMetadataItem?: EnrichedObjectMetadataItem;
  } = {}): Partial<ObjectRecord> => {
    if (!isDefined(objectMetadataItem)) {
      throw new Error(
        doNotTranslate(
          'Object metadata item is required to build RLS defaults',
        ),
      );
    }

    const objectPermissions = getObjectPermissionsForObject(
      objectPermissionsByObjectMetadataId,
      objectMetadataItem.id,
    );
    const predicates =
      findSingleCreateRowLevelPermissionRule(objectPermissions)?.predicates;

    if (!isNonEmptyArray(predicates)) {
      return {};
    }

    const memberIdField = workspaceMemberMetadata.fields.find(
      (field) => field.name === 'id',
    );
    const filters: RecordFilter[] = [];

    for (const predicate of predicates) {
      if (
        predicate.objectMetadataId !== objectMetadataItem.id ||
        isDefined(predicate.relationFieldMetadataId) ||
        isDefined(predicate.workspaceMemberRelationFieldMetadataId)
      ) {
        continue;
      }

      const field = objectMetadataItem.fields.find(
        (field) => field.id === predicate.fieldMetadataId,
      );
      const filter = convertPredicateToRecordFilter(predicate, field);

      if (!isDefined(filter)) {
        continue;
      }

      if (isDefined(predicate.workspaceMemberFieldMetadataId)) {
        if (
          predicate.workspaceMemberFieldMetadataId !== memberIdField?.id ||
          predicate.operand !== RowLevelPermissionPredicateOperand.IS ||
          !isDefined(currentWorkspaceMember)
        ) {
          continue;
        }

        filter.value =
          filter.type === 'RELATION'
            ? buildRelationFilterJsonValue({
                isCurrentWorkspaceMemberSelected: true,
                selectedRecordIds: [currentWorkspaceMember.id],
              })
            : currentWorkspaceMember.id;
      }

      filters.push(filter);
    }

    return buildRecordInputFromFilter({
      currentRecordFilters: filters,
      objectMetadataItem,
      currentWorkspaceMember: currentWorkspaceMember ?? undefined,
      timeZone: userTimezone,
    });
  };

  return { buildRecordInputFromRLSPredicates };
};
