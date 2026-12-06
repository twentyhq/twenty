import { fieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/fieldsWidgetGroupsDraftComponentState';
import { fieldsWidgetUngroupedFieldsDraftComponentState } from '@/page-layout/states/fieldsWidgetUngroupedFieldsDraftComponentState';
import { useFieldsWidgetEditorMode } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetEditorMode';
import { type FieldsWidgetGroupField } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';

type UseUpdateFieldVisibilityInDraftParams = {
  pageLayoutId: string;
  widgetId: string;
};

type FieldVisibilityUpdate = Partial<
  Pick<FieldsWidgetGroupField, 'isVisible' | 'conditionalAvailability'>
>;

export const useUpdateFieldVisibilityInDraft = ({
  pageLayoutId,
  widgetId,
}: UseUpdateFieldVisibilityInDraftParams) => {
  const { editorMode } = useFieldsWidgetEditorMode({ pageLayoutId, widgetId });

  const fieldsWidgetGroupsDraftState = useAtomComponentStateCallbackState(
    fieldsWidgetGroupsDraftComponentState,
    pageLayoutId,
  );

  const fieldsWidgetUngroupedFieldsDraftState =
    useAtomComponentStateCallbackState(
      fieldsWidgetUngroupedFieldsDraftComponentState,
      pageLayoutId,
    );

  const store = useStore();

  const updateFieldVisibility = useCallback(
    (fieldMetadataId: string, update: FieldVisibilityUpdate) => {
      const updateField = (field: FieldsWidgetGroupField) =>
        field.fieldMetadataItem.id === fieldMetadataId
          ? { ...field, ...update }
          : field;

      if (editorMode === 'grouped') {
        store.set(fieldsWidgetGroupsDraftState, (prev) => ({
          ...prev,
          [widgetId]: (prev[widgetId] ?? []).map((group) => ({
            ...group,
            fields: group.fields.map(updateField),
          })),
        }));

        return;
      }

      store.set(fieldsWidgetUngroupedFieldsDraftState, (prev) => ({
        ...prev,
        [widgetId]: (prev[widgetId] ?? []).map(updateField),
      }));
    },
    [
      editorMode,
      fieldsWidgetGroupsDraftState,
      fieldsWidgetUngroupedFieldsDraftState,
      widgetId,
      store,
    ],
  );

  return { updateFieldVisibility };
};
