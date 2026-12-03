import { type MessageDescriptor } from '@lingui/core';
import { msg, t } from '@lingui/core/macro';
import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationValidationResult,
  validateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { doNotTranslate } from 'twenty-shared/i18n';
import { assertUnreachable } from 'twenty-shared/utils';

import { PageLayoutTabExceptionCode } from 'src/engine/metadata-modules/page-layout-tab/exceptions/page-layout-tab.exception';
import { PageLayoutWidgetExceptionCode } from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

const getInvalidDataExceptionCode = (
  metadataName: ConditionalEvaluationMetadataName,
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
}: {
  conditionalAvailability: unknown;
  metadataName: ConditionalEvaluationMetadataName;
}): FlatEntityValidationError<
  PageLayoutWidgetExceptionCode | PageLayoutTabExceptionCode
>[] => {
  const validationResult = validateConditionalEvaluationNode({
    node: conditionalAvailability,
    metadataName,
  });

  if (validationResult.isValid) {
    return [];
  }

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
};
