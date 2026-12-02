import { isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { WIDGET_CONFIGURATION_VIEW_UNIVERSAL_IDENTIFIER_PROPERTY } from 'src/engine/metadata-modules/flat-page-layout-widget/constants/widget-configuration-view-universal-identifier-property.constant';

const VIEW_UNIVERSAL_IDENTIFIER_PROPERTY_BY_CONFIGURATION_TYPE = new Map<
  string,
  string | null
>(Object.entries(WIDGET_CONFIGURATION_VIEW_UNIVERSAL_IDENTIFIER_PROPERTY));

export const getViewUniversalIdentifierFromWidgetUniversalConfiguration = (
  universalConfiguration: unknown,
): string | undefined => {
  if (
    !isPlainObject(universalConfiguration) ||
    !isString(universalConfiguration.configurationType)
  ) {
    return undefined;
  }

  const viewUniversalIdentifierProperty =
    VIEW_UNIVERSAL_IDENTIFIER_PROPERTY_BY_CONFIGURATION_TYPE.get(
      universalConfiguration.configurationType,
    );

  if (!isDefined(viewUniversalIdentifierProperty)) {
    return undefined;
  }

  const viewUniversalIdentifier =
    universalConfiguration[viewUniversalIdentifierProperty];

  return isNonEmptyString(viewUniversalIdentifier)
    ? viewUniversalIdentifier
    : undefined;
};
