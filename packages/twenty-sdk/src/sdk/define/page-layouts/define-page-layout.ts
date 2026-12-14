import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { type PageLayoutConfig } from '@/sdk/define/page-layouts/page-layout-config';
import { convertRuleExpressionsToText } from '@/sdk/define/conditional-availability/convert-rule-expressions-to-text';
import { validateConditionalAvailability } from '@/sdk/define/conditional-availability/validate-conditional-availability';
import { validatePageLayoutWidget } from '@/sdk/define/page-layouts/validate-page-layout-widget';
import { PageLayoutType, PageLayoutWidth } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const definePageLayout: DefineEntity<PageLayoutConfig> = (config) => {
  const errors: string[] = [];

  if (!config.universalIdentifier) {
    errors.push('PageLayout must have a universalIdentifier');
  }

  if (!config.name) {
    errors.push('PageLayout must have a name');
  }

  if (!config.type) {
    errors.push('PageLayout must have a type');
  }

  if (
    isDefined(config.width) &&
    config.type !== PageLayoutType.STANDALONE_PAGE
  ) {
    errors.push('PageLayout width is only supported on STANDALONE_PAGE');
  }

  const pageLayoutWidths: string[] = Object.values(PageLayoutWidth);

  if (isDefined(config.width) && !pageLayoutWidths.includes(config.width)) {
    errors.push(
      `PageLayout width must be one of ${pageLayoutWidths.join(', ')}`,
    );
  }

  for (const tab of config.tabs ?? []) {
    errors.push(
      ...validateConditionalAvailability({
        metadataName: 'pageLayoutTab',
        title: tab.title,
        conditionalAvailability: tab.conditionalAvailability,
      }),
    );

    if (!tab.universalIdentifier) {
      errors.push('PageLayoutTab must have a universalIdentifier');
    }
    if (!tab.title) {
      errors.push('PageLayoutTab must have a title');
    }

    for (const widget of tab.widgets ?? []) {
      errors.push(...validatePageLayoutWidget(widget));
    }
  }

  return createValidationResult({
    config: convertRuleExpressionsToText(config),
    errors,
  });
};
