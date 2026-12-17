import { useStore } from 'jotai';
import { useCallback, useRef } from 'react';

import { useUpsertActivity } from '@/activities/hooks/useUpsertActivity';
import { canCreateActivityState } from '@/activities/states/canCreateActivityState';
import { type Note } from '@/activities/types/Note';
import { type Task } from '@/activities/types/Task';
import { useLabelIdentifierFieldMetadataItem } from '@/object-metadata/hooks/useLabelIdentifierFieldMetadataItem';
import { RichTextFieldEditor } from '@/object-record/record-field/ui/meta-types/input/components/RichTextFieldEditor';
import { type FieldRichTextValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { RICH_TEXT_FIELD_EDITOR_GLOBAL_HOTKEYS_CONFIG } from '@/object-record/record-field/ui/meta-types/input/constants/RichTextFieldEditorGlobalHotkeysConfig';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { isTitleCellInEditModeComponentState } from '@/object-record/record-title-cell/states/isTitleCellInEditModeComponentState';
import { useRecordTitleCellInstanceId } from '@/object-record/record-title-cell/hooks/useRecordTitleCellInstanceId';
import { RecordTitleCellContainerType } from '@/object-record/record-title-cell/types/RecordTitleCellContainerType';
import { usePushFocusItemToFocusStack } from '@/ui/utilities/focus/hooks/usePushFocusItemToFocusStack';
import { useRemoveFocusItemFromFocusStackById } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackById';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { type Editor } from '@tiptap/core';
import { type StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

type ActivityRichTextEditorProps = {
  activityId: string;
  activityObjectNameSingular:
    | StandardObjectNameSingular.Task
    | StandardObjectNameSingular.Note;
};

export const ActivityRichTextEditor = ({
  activityId,
  activityObjectNameSingular,
}: ActivityRichTextEditorProps) => {
  const store = useStore();

  // oxlint-disable-next-line twenty/no-state-useref
  const editorRef = useRef<Editor | null>(null);

  const { upsertActivity } = useUpsertActivity({
    activityObjectNameSingular,
  });

  const [canCreateActivity, setCanCreateActivity] = useAtomState(
    canCreateActivityState,
  );

  const { pushFocusItemToFocusStack } = usePushFocusItemToFocusStack();
  const { removeFocusItemFromFocusStackById } =
    useRemoveFocusItemFromFocusStackById();

  const { labelIdentifierFieldMetadataItem } =
    useLabelIdentifierFieldMetadataItem({
      objectNameSingular: activityObjectNameSingular,
    });

  const recordTitleCellId = useRecordTitleCellInstanceId({
    recordId: activityId,
    fieldName: labelIdentifierFieldMetadataItem?.name,
    containerType: RecordTitleCellContainerType.ShowPage,
  });

  const handlePersistBody = useCallback(
    ({
      richTextValue,
      optimisticRichTextValue,
    }: {
      richTextValue: FieldRichTextValue;
      optimisticRichTextValue: FieldRichTextValue;
    }) => {
      if (!canCreateActivity) {
        setCanCreateActivity(true);
      }

      const activity = store.get(
        recordStoreFamilyState.atomFamily(activityId),
      ) as Task | Note | null;

      if (isDefined(activity)) {
        upsertActivity({
          activity,
          input: { bodyV2: richTextValue },
          optimisticRecord: { bodyV2: optimisticRichTextValue },
        });
      }
    },
    [
      canCreateActivity,
      setCanCreateActivity,
      store,
      activityId,
      upsertActivity,
    ],
  );

  const handleFocus = useCallback(() => {
    const isRecordTitleCellOpen = store.get(
      isTitleCellInEditModeComponentState.atomFamily({
        instanceId: recordTitleCellId,
      }),
    );

    if (isRecordTitleCellOpen) {
      editorRef.current?.commands.blur();
      return;
    }

    pushFocusItemToFocusStack({
      component: {
        instanceId: activityId,
        type: FocusComponentType.ACTIVITY_RICH_TEXT_EDITOR,
      },
      focusId: activityId,
      globalHotkeysConfig: RICH_TEXT_FIELD_EDITOR_GLOBAL_HOTKEYS_CONFIG,
    });
  }, [recordTitleCellId, activityId, pushFocusItemToFocusStack, store]);

  const handleBlur = useCallback(() => {
    const isRecordTitleCellOpen = store.get(
      isTitleCellInEditModeComponentState.atomFamily({
        instanceId: recordTitleCellId,
      }),
    );

    if (isRecordTitleCellOpen) {
      return;
    }

    removeFocusItemFromFocusStackById({ focusId: activityId });
  }, [activityId, recordTitleCellId, removeFocusItemFromFocusStackById, store]);

  return (
    <RichTextFieldEditor
      recordId={activityId}
      objectNameSingular={activityObjectNameSingular}
      fieldName="bodyV2"
      onPersistBody={handlePersistBody}
      onFocus={handleFocus}
      onBlur={handleBlur}
      editorRef={editorRef}
    />
  );
};
