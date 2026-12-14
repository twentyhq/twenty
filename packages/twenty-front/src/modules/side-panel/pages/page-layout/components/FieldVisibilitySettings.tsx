import { ConditionalAvailabilityVisibilitySettings } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityVisibilitySettings';
import { useConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityFilterFields';
import { fieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/fieldsWidgetGroupsDraftComponentState';
import { fieldsWidgetUngroupedFieldsDraftComponentState } from '@/page-layout/states/fieldsWidgetUngroupedFieldsDraftComponentState';
import { fieldsWidgetVisibilityOpenFieldMetadataIdComponentState } from '@/page-layout/states/fieldsWidgetVisibilityOpenFieldMetadataIdComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { useFieldsWidgetEditorMode } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetEditorMode';
import { useUpdateFieldVisibilityInDraft } from '@/page-layout/widgets/fields/hooks/useUpdateFieldVisibilityInDraft';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { isDefined } from 'twenty-shared/utils';

type FieldVisibilitySettingsProps = {
  pageLayoutId: string;
  widgetId: string;
};

export const FieldVisibilitySettings = ({
  pageLayoutId,
  widgetId,
}: FieldVisibilitySettingsProps) => {
  const fieldsWidgetVisibilityOpenFieldMetadataId = useAtomComponentStateValue(
    fieldsWidgetVisibilityOpenFieldMetadataIdComponentState,
    pageLayoutId,
  );
  const fieldsWidgetGroupsDraft = useAtomComponentStateValue(
    fieldsWidgetGroupsDraftComponentState,
    pageLayoutId,
  );
  const fieldsWidgetUngroupedFieldsDraft = useAtomComponentStateValue(
    fieldsWidgetUngroupedFieldsDraftComponentState,
    pageLayoutId,
  );
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const { editorMode } = useFieldsWidgetEditorMode({ pageLayoutId, widgetId });
  const { updateFieldVisibility } = useUpdateFieldVisibilityInDraft({
    pageLayoutId,
    widgetId,
  });
  const filterFields = useConditionalAvailabilityFilterFields({
    objectMetadataId: pageLayoutDraft.objectMetadataId,
  });

  const draftFields =
    editorMode === 'grouped'
      ? (fieldsWidgetGroupsDraft[widgetId] ?? []).flatMap(
          (group) => group.fields,
        )
      : (fieldsWidgetUngroupedFieldsDraft[widgetId] ?? []);

  const field = draftFields.find(
    ({ fieldMetadataItem }) =>
      fieldMetadataItem.id === fieldsWidgetVisibilityOpenFieldMetadataId,
  );

  if (!isDefined(field)) {
    return null;
  }

  return (
    <ConditionalAvailabilityVisibilitySettings
      instanceId={`${widgetId}-${field.fieldMetadataItem.id}`}
      conditionalAvailability={field.conditionalAvailability}
      filterFields={filterFields}
      onConditionalAvailabilityChange={(conditionalAvailability) =>
        updateFieldVisibility({
          fieldMetadataId: field.fieldMetadataItem.id,
          conditionalAvailability,
        })
      }
      isHidden={!field.isVisible}
      onHiddenChange={(isHidden) =>
        updateFieldVisibility({
          fieldMetadataId: field.fieldMetadataItem.id,
          isVisible: !isHidden,
        })
      }
    />
  );
};
