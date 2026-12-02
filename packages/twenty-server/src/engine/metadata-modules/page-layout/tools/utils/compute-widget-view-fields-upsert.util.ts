import {
  isDefined,
  normalizeRecordTableWidgetViewFields,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type UpdatePageLayoutWidgetViewInput } from 'src/engine/metadata-modules/page-layout/tools/types/update-page-layout-widget-view-input.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { buildInvalidViewDataException } from 'src/engine/metadata-modules/page-layout/tools/utils/build-invalid-view-data-exception.util';
import { findDuplicateValue } from 'src/engine/metadata-modules/page-layout/tools/utils/find-duplicate-value.util';
import { resolveWidgetViewFieldByNameOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-view-field-by-name-or-throw.util';
import { type UpsertViewWidgetViewFieldInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-field.input';

type WidgetViewFieldDraft = {
  viewFieldId?: string;
  fieldMetadataId: string;
  isVisible: boolean;
  position: number;
  size?: number;
};

const prependLabelIdentifierDraftWhenMissingOrThrow = ({
  drafts,
  labelIdentifierFieldMetadataId,
  inactiveViewFields,
}: {
  drafts: WidgetViewFieldDraft[];
  labelIdentifierFieldMetadataId: string;
  inactiveViewFields: WidgetViewSnapshot['inactiveViewFields'];
}): WidgetViewFieldDraft[] => {
  if (
    drafts.some(
      (draft) => draft.fieldMetadataId === labelIdentifierFieldMetadataId,
    )
  ) {
    return drafts;
  }

  if (
    inactiveViewFields.some(
      (viewField) =>
        viewField.fieldMetadataId === labelIdentifierFieldMetadataId,
    )
  ) {
    throw buildInvalidViewDataException(
      "The record name field was removed from this widget's view and cannot be re-added by a tool; ask the user to add it back in Edit Layout.",
    );
  }

  return [
    {
      fieldMetadataId: labelIdentifierFieldMetadataId,
      isVisible: true,
      position: 0,
    },
    ...drafts,
  ];
};

export const computeWidgetViewFieldsUpsert = ({
  fields,
  snapshot,
  flatFieldMetadataMaps,
}: {
  fields: NonNullable<UpdatePageLayoutWidgetViewInput['fields']>;
  snapshot: Pick<
    WidgetViewSnapshot,
    'flatObjectMetadata' | 'activeViewFields' | 'inactiveViewFields'
  >;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): UpsertViewWidgetViewFieldInput[] => {
  const duplicateFieldName = findDuplicateValue(
    fields
      .filter(({ extraColumnId }) => !isDefined(extraColumnId))
      .map(({ fieldName }) => fieldName),
  );

  if (isDefined(duplicateFieldName)) {
    throw buildInvalidViewDataException(
      `Field "${duplicateFieldName}" is listed twice in fields.`,
    );
  }

  const listedExtraColumnIds = fields
    .map(({ extraColumnId }) => extraColumnId)
    .filter(isDefined);

  const duplicateExtraColumnId = findDuplicateValue(listedExtraColumnIds);

  if (isDefined(duplicateExtraColumnId)) {
    throw buildInvalidViewDataException(
      `Extra column "${duplicateExtraColumnId}" is listed twice in fields.`,
    );
  }

  if (fields.every(({ isVisible }) => isVisible === false)) {
    throw buildInvalidViewDataException(
      'fields lists every column to keep, so an empty list or a list with only hidden fields would hide all columns. Send the whole list from get_page_layout_widget with isVisible:false only on the fields to hide.',
    );
  }

  const canonicalViewFields = snapshot.activeViewFields.filter(
    (viewField) => viewField.isCanonical,
  );

  const extraViewFields = snapshot.activeViewFields.filter(
    (viewField) => !viewField.isCanonical,
  );

  const { labelIdentifierFieldMetadataId } = snapshot.flatObjectMetadata;

  const listedDrafts = fields.map<WidgetViewFieldDraft>(
    ({ fieldName, isVisible, size, extraColumnId }, index) => {
      const flatFieldMetadata = resolveWidgetViewFieldByNameOrThrow({
        fieldName,
        flatObjectMetadata: snapshot.flatObjectMetadata,
        flatFieldMetadataMaps,
      });

      if (isDefined(extraColumnId)) {
        if (flatFieldMetadata.id === labelIdentifierFieldMetadataId) {
          throw buildInvalidViewDataException(
            `Field "${fieldName}" is the record name field, which always stays first and visible; list it once, without extraColumnId.`,
          );
        }

        const extraViewField = extraViewFields.find(
          (viewField) =>
            viewField.id === extraColumnId &&
            viewField.fieldMetadataId === flatFieldMetadata.id,
        );

        if (!isDefined(extraViewField)) {
          throw buildInvalidViewDataException(
            `Field "${fieldName}" has no extra column "${extraColumnId}" in this widget's view. Send extraColumnId only as get_page_layout_widget returns it; new extra columns are added by the user in Edit Layout.`,
          );
        }

        return {
          viewFieldId: extraViewField.id,
          fieldMetadataId: flatFieldMetadata.id,
          isVisible: isVisible ?? true,
          position: index + 1,
          ...(isDefined(size) && { size }),
        };
      }

      const existingViewField = canonicalViewFields.find(
        (viewField) => viewField.fieldMetadataId === flatFieldMetadata.id,
      );

      if (
        !isDefined(existingViewField) &&
        snapshot.inactiveViewFields.some(
          (viewField) => viewField.fieldMetadataId === flatFieldMetadata.id,
        )
      ) {
        throw buildInvalidViewDataException(
          `Field "${fieldName}" was removed from this widget's view and cannot be re-added by a tool; ask the user to add it back in Edit Layout.`,
        );
      }

      return {
        viewFieldId: existingViewField?.id,
        fieldMetadataId: flatFieldMetadata.id,
        isVisible: isVisible ?? true,
        position: index + 1,
        ...(isDefined(size) && { size }),
      };
    },
  );

  const listedFieldMetadataIds = new Set(
    listedDrafts
      .filter((_draft, index) => !isDefined(fields[index].extraColumnId))
      .map((draft) => draft.fieldMetadataId),
  );

  const hiddenDrafts = [
    ...canonicalViewFields.filter(
      (viewField) => !listedFieldMetadataIds.has(viewField.fieldMetadataId),
    ),
    ...extraViewFields.filter(
      (viewField) => !listedExtraColumnIds.includes(viewField.id),
    ),
  ].map<WidgetViewFieldDraft>((viewField, index) => ({
    viewFieldId: viewField.id,
    fieldMetadataId: viewField.fieldMetadataId,
    isVisible: false,
    position: listedDrafts.length + 1 + index,
  }));

  const drafts = [...listedDrafts, ...hiddenDrafts];

  const normalizedDrafts = isDefined(labelIdentifierFieldMetadataId)
    ? normalizeRecordTableWidgetViewFields({
        viewFields: prependLabelIdentifierDraftWhenMissingOrThrow({
          drafts,
          labelIdentifierFieldMetadataId,
          inactiveViewFields: snapshot.inactiveViewFields,
        }),
        labelIdentifierFieldMetadataId,
      })
    : drafts;

  return normalizedDrafts.map(
    ({ viewFieldId, fieldMetadataId, isVisible, position, size }) => ({
      ...(isDefined(viewFieldId) ? { viewFieldId } : { fieldMetadataId }),
      isVisible,
      position,
      ...(isDefined(size) && { size }),
    }),
  );
};
