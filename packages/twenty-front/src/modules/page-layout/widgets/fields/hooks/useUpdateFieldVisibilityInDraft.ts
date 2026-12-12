import { fieldsWidgetEditorModeDraftComponentState } from '@/page-layout/states/fieldsWidgetEditorModeDraftComponentState';
import { fieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/fieldsWidgetGroupsDraftComponentState';
import { fieldsWidgetUngroupedFieldsDraftComponentState } from '@/page-layout/states/fieldsWidgetUngroupedFieldsDraftComponentState';
import { type FieldsWidgetGroupField } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';

type UseUpdateFieldVisibilityInDraftParams = {
  pageLayoutId: string;
  widgetId: string;
};

type UpdateFieldVisibilityParams = {
  fieldMetadataId: string;
} & Partial<
  Pick<FieldsWidgetGroupField, 'isVisible' | 'conditionalAvailability'>
>;

export const useUpdateFieldVisibilityInDraft = ({
  pageLayoutId,
  widgetId,
}: UseUpdateFieldVisibilityInDraftParams) => {
  const fieldsWidgetEditorModeDraftState = useAtomComponentStateCallbackState(
    fieldsWidgetEditorModeDraftComponentState,
    pageLayoutId,
  );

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
    ({ fieldMetadataId, ...update }: UpdateFieldVisibilityParams) => {
      const updateField = (field: FieldsWidgetGroupField) =>
        field.fieldMetadataItem.id === fieldMetadataId
          ? { ...field, ...update }
          : field;

      const editorMode = store.get(fieldsWidgetEditorModeDraftState)[widgetId];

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
      fieldsWidgetEditorModeDraftState,
      fieldsWidgetGroupsDraftState,
      fieldsWidgetUngroupedFieldsDraftState,
      widgetId,
      store,
    ],
  );

  return { updateFieldVisibility };
};
