import { msg, t } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { type HTTPMethod } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

type RoutedFlatTrigger = Pick<
  UniversalFlatTrigger,
  | 'universalIdentifier'
  | 'applicationUniversalIdentifier'
  | 'type'
  | 'universalSettings'
>;

type RoutedFlatTriggerMaps = {
  byUniversalIdentifier: Partial<Record<string, RoutedFlatTrigger>>;
};

const listRouteKeys = (flatTrigger: RoutedFlatTrigger): string[] => {
  if (
    !isPlainObject(flatTrigger.universalSettings) ||
    !isFlatTriggerOfType(flatTrigger, 'ROUTE')
  ) {
    return [];
  }

  const { path, httpMethods } = flatTrigger.universalSettings;

  // Two parameters of different names match the same requests
  return isString(path) && Array.isArray(httpMethods)
    ? httpMethods.map(
        (httpMethod: HTTPMethod) =>
          `${httpMethod} ${path.replace(/:\w+/g, ':')}`,
      )
    : [];
};

// Other applications may serve the same route on a public domain of their own.
// A trigger already sharing its route is left alone until its route changes.
export const validateFlatTriggerRouteIsUnique = ({
  flatTrigger,
  flatTriggerMaps,
  finalFlatTriggerMaps,
}: {
  flatTrigger: RoutedFlatTrigger;
  flatTriggerMaps: RoutedFlatTriggerMaps;
  // Two routes can swap their paths in one change, so others are read as they end up
  finalFlatTriggerMaps: RoutedFlatTriggerMaps;
}): FlatEntityValidationError<TriggerExceptionCode>[] => {
  const storedFlatTrigger =
    flatTriggerMaps.byUniversalIdentifier[flatTrigger.universalIdentifier];
  const storedRouteKeys = isDefined(storedFlatTrigger)
    ? listRouteKeys(storedFlatTrigger)
    : [];
  const newRouteKeys = listRouteKeys(flatTrigger).filter(
    (routeKey) => !storedRouteKeys.includes(routeKey),
  );

  if (newRouteKeys.length === 0) {
    return [];
  }

  const isRouteTaken = Object.values(finalFlatTriggerMaps.byUniversalIdentifier)
    .filter(isDefined)
    .some(
      (otherFlatTrigger) =>
        otherFlatTrigger.universalIdentifier !==
          flatTrigger.universalIdentifier &&
        otherFlatTrigger.applicationUniversalIdentifier ===
          flatTrigger.applicationUniversalIdentifier &&
        listRouteKeys(otherFlatTrigger).some((routeKey) =>
          newRouteKeys.includes(routeKey),
        ),
    );

  return isRouteTaken
    ? [
        {
          code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
          message: t`Another route trigger already answers this method and path`,
          userFriendlyMessage: msg`Another trigger already answers this method and path`,
        },
      ]
    : [];
};
