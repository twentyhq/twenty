import { Injectable } from '@nestjs/common';

import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { fastDeepEqual, isDefined } from 'twenty-shared/utils';

import { type FlatEntityOperationRecord } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { isConditionalAvailabilityReadingField } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/utils/is-conditional-availability-reading-field.util';
import { removeOverriddenConditionalAvailabilityReadingField } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/utils/remove-overridden-conditional-availability-reading-field.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectOperationsByMetadataName } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-operations-by-metadata-name.type';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

type ConditionalAvailabilityMetadataName =
  | 'pageLayoutTab'
  | 'pageLayoutWidget'
  | 'viewField';

@Injectable()
export class FieldConditionalAvailabilityOnDeleteSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'delete',
    metadataName: 'fieldMetadata',
    name: 'fieldConditionalAvailabilityOnDelete',
    description:
      'When a field is deleted, clear every visibility rule that reads it on page layout tabs, page layout widgets and view fields, overrides included, so no rule points at a missing field. A cleared override falls back to the rule beneath it. Noop when the object is deleted too, since its layouts go with it.',
  },
) {
  buildSideEffects({
    flatEntity: flatFieldMetadata,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'fieldMetadata'>): MetadataSideEffectResult {
    if (
      isDefined(
        allFlatEntityOperationRecordByMetadataName.objectMetadata
          ?.flatEntityToDelete[
          flatFieldMetadata.objectMetadataUniversalIdentifier
        ],
      )
    ) {
      return { status: 'noop' };
    }

    const fieldMetadataUniversalIdentifier =
      flatFieldMetadata.universalIdentifier;

    const isReadingField = (
      conditionalAvailability: ConditionalEvaluationNode | null,
    ) =>
      isConditionalAvailabilityReadingField({
        conditionalAvailability,
        fieldMetadataUniversalIdentifier,
      });

    const operations: MetadataSideEffectOperationsByMetadataName = {};

    const pageLayoutTabToUpdate = this.computeFlatEntityToUpdate({
      flatEntities: Object.values(
        relatedFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier,
      ),
      pendingOperations:
        allFlatEntityOperationRecordByMetadataName.pageLayoutTab,
      computeUpdatedFlatEntity: (flatPageLayoutTab) => ({
        ...flatPageLayoutTab,
        conditionalAvailability: isReadingField(
          flatPageLayoutTab.conditionalAvailability,
        )
          ? null
          : flatPageLayoutTab.conditionalAvailability,
        overrides: isDefined(flatPageLayoutTab.overrides)
          ? removeOverriddenConditionalAvailabilityReadingField({
              metadataName: 'pageLayoutTab',
              overrides: flatPageLayoutTab.overrides,
              fieldMetadataUniversalIdentifier,
            })
          : flatPageLayoutTab.overrides,
      }),
    });

    if (Object.keys(pageLayoutTabToUpdate).length > 0) {
      operations.pageLayoutTab = { flatEntityToUpdate: pageLayoutTabToUpdate };
    }

    const pageLayoutWidgetToUpdate = this.computeFlatEntityToUpdate({
      flatEntities: Object.values(
        relatedFlatEntityMaps.flatPageLayoutWidgetMaps.byUniversalIdentifier,
      ),
      pendingOperations:
        allFlatEntityOperationRecordByMetadataName.pageLayoutWidget,
      computeUpdatedFlatEntity: (flatPageLayoutWidget) => ({
        ...flatPageLayoutWidget,
        conditionalAvailability: isReadingField(
          flatPageLayoutWidget.conditionalAvailability,
        )
          ? null
          : flatPageLayoutWidget.conditionalAvailability,
        universalOverrides: isDefined(flatPageLayoutWidget.universalOverrides)
          ? removeOverriddenConditionalAvailabilityReadingField({
              metadataName: 'pageLayoutWidget',
              overrides: flatPageLayoutWidget.universalOverrides,
              fieldMetadataUniversalIdentifier,
            })
          : flatPageLayoutWidget.universalOverrides,
      }),
    });

    if (Object.keys(pageLayoutWidgetToUpdate).length > 0) {
      operations.pageLayoutWidget = {
        flatEntityToUpdate: pageLayoutWidgetToUpdate,
      };
    }

    const viewFieldToUpdate = this.computeFlatEntityToUpdate({
      flatEntities: Object.values(
        relatedFlatEntityMaps.flatViewFieldMaps.byUniversalIdentifier,
      ),
      pendingOperations: allFlatEntityOperationRecordByMetadataName.viewField,
      computeUpdatedFlatEntity: (flatViewField) => ({
        ...flatViewField,
        conditionalAvailability: isReadingField(
          flatViewField.conditionalAvailability,
        )
          ? null
          : flatViewField.conditionalAvailability,
        universalOverrides: isDefined(flatViewField.universalOverrides)
          ? removeOverriddenConditionalAvailabilityReadingField({
              metadataName: 'viewField',
              overrides: flatViewField.universalOverrides,
              fieldMetadataUniversalIdentifier,
            })
          : flatViewField.universalOverrides,
      }),
    });

    if (Object.keys(viewFieldToUpdate).length > 0) {
      operations.viewField = { flatEntityToUpdate: viewFieldToUpdate };
    }

    if (Object.keys(operations).length === 0) {
      return { status: 'noop' };
    }

    return { status: 'success', operations };
  }

  private computeFlatEntityToUpdate<
    TMetadataName extends ConditionalAvailabilityMetadataName,
  >({
    flatEntities,
    pendingOperations,
    computeUpdatedFlatEntity,
  }: {
    flatEntities: (MetadataUniversalFlatEntity<TMetadataName> | undefined)[];
    pendingOperations: FlatEntityOperationRecord<TMetadataName> | undefined;
    computeUpdatedFlatEntity: (
      flatEntity: MetadataUniversalFlatEntity<TMetadataName>,
    ) => MetadataUniversalFlatEntity<TMetadataName>;
  }): Record<string, MetadataUniversalFlatEntity<TMetadataName>> {
    const flatEntityToUpdate: Record<
      string,
      MetadataUniversalFlatEntity<TMetadataName>
    > = {};

    for (const existingFlatEntity of flatEntities) {
      if (
        !isDefined(existingFlatEntity) ||
        isDefined(
          pendingOperations?.flatEntityToDelete[
            existingFlatEntity.universalIdentifier
          ],
        )
      ) {
        continue;
      }

      const flatEntity =
        pendingOperations?.flatEntityToUpdate[
          existingFlatEntity.universalIdentifier
        ] ?? existingFlatEntity;

      const updatedFlatEntity = computeUpdatedFlatEntity(flatEntity);

      if (!fastDeepEqual(updatedFlatEntity, flatEntity)) {
        flatEntityToUpdate[flatEntity.universalIdentifier] = updatedFlatEntity;
      }
    }

    return flatEntityToUpdate;
  }
}
