import { activityTargetableEntityArrayState } from '@/activities/states/activityTargetableEntityArrayState';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { type WorkspaceMember } from '@/workspace-member/types/WorkspaceMember';

import { isUpsertingActivityInDBState } from '@/activities/states/isCreatingActivityInDBState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { type ActivityTargetableObject } from '@/activities/types/ActivityTargetableEntity';
import { type Note } from '@/activities/types/Note';
import { type Task } from '@/activities/types/Task';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { useCreateManyRecords } from '@/object-record/hooks/useCreateManyRecords';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { findTargetFieldInfo } from '@/object-record/record-field/ui/utils/junction/findTargetFieldInfo';
import { useObjectMorphJunctionConfigOrThrow } from '@/object-record/record-field/ui/hooks/useObjectMorphJunctionConfigOrThrow';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { isDefined } from 'twenty-shared/utils';

export const useOpenCreateActivityDrawer = ({
  activityObjectNameSingular,
}: {
  activityObjectNameSingular:
    | StandardObjectNameSingular.Note
    | StandardObjectNameSingular.Task;
}) => {
  const { createOneRecord: createOneActivity } = useCreateOneRecord<
    (Task | Note) & { position: 'first' | 'last' }
  >({
    objectNameSingular: activityObjectNameSingular,
  });

  const { objectMetadataItems } = useObjectMetadataItems();

  const { objectMetadataItem: activityObjectMetadataItem } =
    useObjectMetadataItem({ objectNameSingular: activityObjectNameSingular });

  const morphJunctionConfig = useObjectMorphJunctionConfigOrThrow({
    objectNameSingular: activityObjectNameSingular,
  });

  const { createManyRecords: createActivityTargets } = useCreateManyRecords({
    objectNameSingular: morphJunctionConfig.junctionObjectMetadata.nameSingular,
    shouldMatchRootQueryFilter: true,
  });

  const setActivityTargetableEntityArray = useSetAtomState(
    activityTargetableEntityArrayState,
  );

  const setIsUpsertingActivityInDB = useSetAtomState(
    isUpsertingActivityInDBState,
  );

  const setNewRecordTitleCellToOpen = useSetAtomState(
    newRecordTitleCellToOpenState,
  );

  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { openRecordShowPage } = useOpenRecordShowPage();
  const workspaceSurface = useWorkspaceSurface();

  const openCreatedActivity = (activityId: string) => {
    if (workspaceSurface.type === 'side-panel') {
      openRecordInSidePanel({
        recordId: activityId,
        objectNameSingular: activityObjectNameSingular,
        isNewRecord: true,
      });

      return;
    }

    const labelIdentifierFieldMetadataItem =
      getLabelIdentifierFieldMetadataItem(activityObjectMetadataItem);

    if (isDefined(labelIdentifierFieldMetadataItem)) {
      setNewRecordTitleCellToOpen({
        recordId: activityId,
        fieldName: labelIdentifierFieldMetadataItem.name,
      });
    }

    openRecordShowPage({
      recordId: activityId,
      objectNameSingular: activityObjectNameSingular,
      shouldOpenBesideCurrentPage: true,
    });
  };

  const openCreateActivityDrawer = async ({
    targetableObjects,
    customAssignee,
  }: {
    targetableObjects: ActivityTargetableObject[];
    customAssignee?: WorkspaceMember;
  }) => {
    const activity = await createOneActivity({
      ...(activityObjectNameSingular === StandardObjectNameSingular.Task
        ? {
            assigneeId: customAssignee?.id,
          }
        : {}),
      position: 'last',
    });

    const { junctionObjectMetadata, sourceJoinColumnName } =
      morphJunctionConfig;

    const supportedTargets = targetableObjects.flatMap((targetableObject) => {
      const targetObjectMetadata = objectMetadataItems.find(
        (item) =>
          item.nameSingular === targetableObject.targetObjectNameSingular,
      );
      const targetFieldInfo = findTargetFieldInfo(
        junctionObjectMetadata.fields,
        targetObjectMetadata?.id ?? '',
        objectMetadataItems,
      );

      if (!isDefined(targetFieldInfo?.joinColumnName)) {
        return [];
      }

      return [
        { targetableObject, joinColumnName: targetFieldInfo.joinColumnName },
      ];
    });

    if (supportedTargets.length > 0) {
      const recordsToCreate = supportedTargets.map(
        ({ targetableObject, joinColumnName }) => ({
          [sourceJoinColumnName]: activity.id,
          [joinColumnName]: targetableObject.id,
        }),
      );

      await createActivityTargets({ recordsToCreate, upsert: true });
    }

    setActivityTargetableEntityArray(
      supportedTargets.map(({ targetableObject }) => targetableObject),
    );

    openCreatedActivity(activity.id);

    setIsUpsertingActivityInDB(false);
  };

  return openCreateActivityDrawer;
};
