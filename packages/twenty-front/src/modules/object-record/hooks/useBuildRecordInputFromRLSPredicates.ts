/* @license Enterprise */

import { useMemo } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getRLSPrefill } from '@/object-record/utils/getRLSPrefill';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type WorkspaceMember } from '@/workspace-member/types/WorkspaceMember';

export const useBuildRecordInputFromRLSPredicates = ({
  objectMetadataItem,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
}) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const { objectMetadataItem: workspaceMemberObjectMetadataItem } =
    useObjectMetadataItem({
      objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    });
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();

  const { recordGqlFields, buildRecordInput } = useMemo(
    () =>
      getRLSPrefill({
        objectMetadataItem,
        objectPermissionsByObjectMetadataId,
        readableMemberFields: workspaceMemberObjectMetadataItem.readableFields,
        currentWorkspaceMember,
      }),
    [
      objectMetadataItem,
      objectPermissionsByObjectMetadataId,
      workspaceMemberObjectMetadataItem.readableFields,
      currentWorkspaceMember,
    ],
  );

  const { record, error } = useFindOneRecord<
    ObjectRecord & Partial<WorkspaceMember>
  >({
    objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
    objectRecordId: currentWorkspaceMember?.id,
    recordGqlFields,
    skip: Object.keys(recordGqlFields).every((name) => name === 'id'),
  });

  return {
    buildRecordInputFromRLSPredicates: () =>
      buildRecordInput(isDefined(error) ? undefined : record),
  };
};
