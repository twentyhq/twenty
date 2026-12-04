import { type MessageDescriptor } from '@lingui/core';
import { msg, t } from '@lingui/core/macro';
import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationValidationResult,
  validateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { doNotTranslate } from 'twenty-shared/i18n';
import { RelationType } from 'twenty-shared/types';
import {
  assertUnreachable,
  isDefined,
  listExpressionFieldNodes,
} from 'twenty-shared/utils';

import { isRelationUniversalFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-relation-universal-flat-field-metadata-of-type.util';
import { PageLayoutTabExceptionCode } from 'src/engine/metadata-modules/page-layout-tab/exceptions/page-layout-tab.exception';
import { PageLayoutWidgetExceptionCode } from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

type PageLayoutConditionalEvaluationMetadataName = Extract<
  ConditionalEvaluationMetadataName,
  'pageLayoutWidget' | 'pageLayoutTab'
>;

const getInvalidDataExceptionCode = (
  metadataName: PageLayoutConditionalEvaluationMetadataName,
): PageLayoutWidgetExceptionCode | PageLayoutTabExceptionCode => {
  switch (metadataName) {
    case 'pageLayoutWidget':
      return PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA;
    case 'pageLayoutTab':
      return PageLayoutTabExceptionCode.INVALID_PAGE_LAYOUT_TAB_DATA;
    default:
      return assertUnreachable(metadataName);
  }
};

const getConditionalAvailabilityUserFriendlyMessage = (
  failedValidationResult: Extract<
    ConditionalEvaluationValidationResult,
    { isValid: false }
  >,
): MessageDescriptor => {
  switch (failedValidationResult.errorCode) {
    case 'RULE_TOO_LARGE':
      return msg`Visibility restriction has too many conditions`;
    case 'UNKNOWN_NAME': {
      const { name } = failedValidationResult.errorParams;

      return msg`"${name}" cannot be used in this visibility restriction`;
    }
    case 'INVALID_NODE':
      return msg`Visibility restriction cannot be read`;
    default:
      return assertUnreachable(failedValidationResult);
  }
};

export const validatePageLayoutConditionalAvailability = ({
  conditionalAvailability,
  metadataName,
  pageLayoutUniversalIdentifier,
  flatEntityMaps: { flatFieldMetadataMaps, flatPageLayoutMaps },
}: {
  conditionalAvailability: unknown;
  metadataName: PageLayoutConditionalEvaluationMetadataName;
  pageLayoutUniversalIdentifier: string | undefined;
  flatEntityMaps: Pick<
    AllUniversalFlatEntityMaps,
    'flatFieldMetadataMaps' | 'flatPageLayoutMaps'
  >;
}): FlatEntityValidationError<
  PageLayoutWidgetExceptionCode | PageLayoutTabExceptionCode
>[] => {
  const validationResult = validateConditionalEvaluationNode({
    node: conditionalAvailability,
    metadataName,
  });

  if (!validationResult.isValid) {
    const untranslatedErrorMessage = doNotTranslate(
      validationResult.errorMessage,
    );

    return [
      {
        code: getInvalidDataExceptionCode(metadataName),
        message: t`Invalid visibility restriction: ${untranslatedErrorMessage}`,
        userFriendlyMessage:
          getConditionalAvailabilityUserFriendlyMessage(validationResult),
        value: validationResult,
      },
    ];
  }

  if (!isDefined(validationResult.node)) {
    return [];
  }

  const objectUniversalIdentifier = isDefined(pageLayoutUniversalIdentifier)
    ? flatPageLayoutMaps.byUniversalIdentifier[pageLayoutUniversalIdentifier]
        ?.objectMetadataUniversalIdentifier
    : undefined;

  for (const {
    fieldUniversalIdentifier,
    relationFieldUniversalIdentifier,
  } of listExpressionFieldNodes(validationResult.node)) {
    const rootFieldUniversalIdentifier =
      relationFieldUniversalIdentifier ?? fieldUniversalIdentifier;
    const rootField =
      flatFieldMetadataMaps.byUniversalIdentifier[rootFieldUniversalIdentifier];

    if (
      !isDefined(rootField?.objectMetadataUniversalIdentifier) ||
      (isDefined(objectUniversalIdentifier) &&
        rootField.objectMetadataUniversalIdentifier !==
          objectUniversalIdentifier)
    ) {
      return [
        {
          code: getInvalidDataExceptionCode(metadataName),
          message: t`Visibility restriction field "${rootFieldUniversalIdentifier}" was not found on the page layout's object`,
          userFriendlyMessage: msg`Visibility restriction field was not found on the page layout's object`,
          value: rootFieldUniversalIdentifier,
        },
      ];
    }

    if (isDefined(relationFieldUniversalIdentifier)) {
      const targetField =
        flatFieldMetadataMaps.byUniversalIdentifier[fieldUniversalIdentifier];

      if (
        !isRelationUniversalFlatFieldMetadataOfType({
          flatFieldMetadata: rootField,
          relationType: RelationType.MANY_TO_ONE,
        }) ||
        !isDefined(targetField) ||
        targetField.objectMetadataUniversalIdentifier !==
          rootField.relationTargetObjectMetadataUniversalIdentifier
      ) {
        return [
          {
            code: getInvalidDataExceptionCode(metadataName),
            message: t`Visibility restriction field "${fieldUniversalIdentifier}" cannot be reached through relation "${relationFieldUniversalIdentifier}"`,
            userFriendlyMessage: msg`Visibility restriction field was not found on the related object`,
            value: fieldUniversalIdentifier,
          },
        ];
      }
    }
  }

  return [];
};
