import { msg, t } from '@lingui/core/macro';
import {
  type ConditionalEvaluationNode,
  listConditionalEvaluationNodes,
} from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import { type OrchestratorFailureReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';

type ConditionalAvailabilityFlatFieldMetadataMaps = {
  byUniversalIdentifier: Partial<
    Record<
      string,
      Pick<
        UniversalFlatFieldMetadata,
        | 'name'
        | 'objectMetadataUniversalIdentifier'
        | 'isActive'
        | 'overrides'
        | 'applicationUniversalIdentifier'
      >
    >
  >;
};

const isFieldMetadataActive = ({
  flatFieldMetadataMaps,
  universalIdentifier,
}: {
  flatFieldMetadataMaps: ConditionalAvailabilityFlatFieldMetadataMaps;
  universalIdentifier: string;
}): boolean => {
  const flatFieldMetadata =
    flatFieldMetadataMaps.byUniversalIdentifier[universalIdentifier];

  return (
    isDefined(flatFieldMetadata) &&
    resolveEffectiveFlatEntityProperty({
      metadataName: 'fieldMetadata',
      flatEntity: flatFieldMetadata,
      property: 'isActive',
    })
  );
};

const isConditionalAvailabilityUsingField = ({
  conditionalAvailability,
  fieldUniversalIdentifier,
}: {
  conditionalAvailability: ConditionalEvaluationNode | null | undefined;
  fieldUniversalIdentifier: string;
}): boolean =>
  isDefined(conditionalAvailability) &&
  listConditionalEvaluationNodes({ node: conditionalAvailability }).some(
    (node) =>
      node.type === 'FIELD' &&
      (node.fieldUniversalIdentifier === fieldUniversalIdentifier ||
        node.relationFieldUniversalIdentifier === fieldUniversalIdentifier),
  );

export const validateFieldMetadataNotUsedByConditionalAvailabilityCrossEntity =
  ({
    fromFlatFieldMetadataMaps,
    optimisticUniversalFlatMaps: {
      flatFieldMetadataMaps,
      flatPageLayoutWidgetMaps,
    },
    orchestratorActionsReport,
  }: {
    fromFlatFieldMetadataMaps:
      | ConditionalAvailabilityFlatFieldMetadataMaps
      | undefined;
    optimisticUniversalFlatMaps: {
      flatFieldMetadataMaps: ConditionalAvailabilityFlatFieldMetadataMaps;
      flatPageLayoutWidgetMaps: {
        byUniversalIdentifier: Partial<
          Record<
            string,
            Pick<
              UniversalFlatPageLayoutWidget,
              | 'title'
              | 'isActive'
              | 'conditionalAvailability'
              | 'universalOverrides'
              | 'applicationUniversalIdentifier'
            >
          >
        >;
      };
    };
    orchestratorActionsReport: {
      fieldMetadata: Record<
        'delete' | 'update',
        { universalIdentifier: string }[]
      >;
      objectMetadata: Record<'delete', { universalIdentifier: string }[]>;
    };
  }): Pick<OrchestratorFailureReport, 'fieldMetadata'> => {
    const validationErrors: Pick<OrchestratorFailureReport, 'fieldMetadata'> = {
      fieldMetadata: [],
    };

    if (!isDefined(fromFlatFieldMetadataMaps)) {
      return validationErrors;
    }

    const removedFieldActions = [
      ...orchestratorActionsReport.fieldMetadata.delete.map(
        ({ universalIdentifier }) => ({
          universalIdentifier,
          type: 'delete' as const,
        }),
      ),
      ...orchestratorActionsReport.fieldMetadata.update
        .filter(
          ({ universalIdentifier }) =>
            isFieldMetadataActive({
              flatFieldMetadataMaps: fromFlatFieldMetadataMaps,
              universalIdentifier,
            }) &&
            !isFieldMetadataActive({
              flatFieldMetadataMaps,
              universalIdentifier,
            }),
        )
        .map(({ universalIdentifier }) => ({
          universalIdentifier,
          type: 'update' as const,
        })),
    ];

    if (removedFieldActions.length === 0) {
      return validationErrors;
    }

    const deletedObjectUniversalIdentifiers = new Set(
      orchestratorActionsReport.objectMetadata.delete.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    );

    const activeWidgets = Object.values(
      flatPageLayoutWidgetMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (widget) =>
          resolveEffectiveUniversalFlatEntityProperty({
            metadataName: 'pageLayoutWidget',
            universalFlatEntity: widget,
            property: 'isActive',
          }) !== false,
      );

    for (const { universalIdentifier, type } of removedFieldActions) {
      const fromFlatFieldMetadata =
        fromFlatFieldMetadataMaps.byUniversalIdentifier[universalIdentifier];

      if (
        !isDefined(fromFlatFieldMetadata) ||
        deletedObjectUniversalIdentifiers.has(
          fromFlatFieldMetadata.objectMetadataUniversalIdentifier,
        )
      ) {
        continue;
      }

      const widgetTitles = activeWidgets
        .filter((widget) =>
          isConditionalAvailabilityUsingField({
            conditionalAvailability:
              resolveEffectiveUniversalFlatEntityProperty({
                metadataName: 'pageLayoutWidget',
                universalFlatEntity: widget,
                property: 'conditionalAvailability',
              }),
            fieldUniversalIdentifier: universalIdentifier,
          }),
        )
        .map(({ title }) => title);

      if (widgetTitles.length === 0) {
        continue;
      }

      const fieldName = fromFlatFieldMetadata.name;
      const widgetTitleList = widgetTitles.join(', ');

      const failedValidation = getEmptyFlatEntityValidationError({
        flatEntityMinimalInformation: {
          universalIdentifier,
          name: fieldName,
          objectMetadataUniversalIdentifier:
            fromFlatFieldMetadata.objectMetadataUniversalIdentifier,
        },
        metadataName: 'fieldMetadata',
        type,
      });

      failedValidation.errors.push({
        code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
        message: t`Field ${fieldName} is used by the visibility restriction of widgets: ${widgetTitleList}`,
        userFriendlyMessage: msg`A widget visibility restriction uses this field (${widgetTitleList}). Remove the field from the restriction first.`,
        value: widgetTitles,
      });

      validationErrors.fieldMetadata.push(failedValidation);
    }

    return validationErrors;
  };
