import { isArray, isNonEmptyString } from '@sniptt/guards';
import semver from 'semver';
import { type RequiredApplicationManifest } from 'twenty-shared/application';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isPlainObject, isValidUuid } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

const throwInvalidInput = (message: string): never => {
  throw new ApplicationException(
    doNotTranslate(message),
    ApplicationExceptionCode.INVALID_INPUT,
  );
};

const toRequiredApplicationOrThrow = (
  requiredApplication: unknown,
): RequiredApplicationManifest => {
  if (!isPlainObject(requiredApplication)) {
    return throwInvalidInput(
      'Each required application must be an object with a universalIdentifier and a versionRange',
    );
  }

  const { universalIdentifier, versionRange } = requiredApplication;

  if (
    !isNonEmptyString(universalIdentifier) ||
    !isValidUuid(universalIdentifier)
  ) {
    return throwInvalidInput(
      `Required application "${String(universalIdentifier)}" must be identified by a UUID`,
    );
  }

  if (
    !isNonEmptyString(versionRange) ||
    !isDefined(semver.validRange(versionRange))
  ) {
    return throwInvalidInput(
      `Required application "${universalIdentifier}" has an invalid versionRange: "${String(versionRange)}"`,
    );
  }

  return {
    universalIdentifier: universalIdentifier.toLowerCase(),
    versionRange,
  };
};

export const toRequiredApplicationsOrThrow = ({
  requiredApplications,
  applicationUniversalIdentifier,
}: {
  requiredApplications: unknown;
  applicationUniversalIdentifier: string;
}): RequiredApplicationManifest[] => {
  if (!isDefined(requiredApplications)) {
    return [];
  }

  if (!isArray(requiredApplications)) {
    return throwInvalidInput('requiredApplications must be an array');
  }

  const validRequiredApplications = requiredApplications.map(
    toRequiredApplicationOrThrow,
  );
  const seenUniversalIdentifiers = new Set<string>();

  for (const { universalIdentifier } of validRequiredApplications) {
    if (universalIdentifier === applicationUniversalIdentifier.toLowerCase()) {
      throwInvalidInput('Application cannot require itself');
    }

    if (seenUniversalIdentifiers.has(universalIdentifier)) {
      throwInvalidInput(
        `Required application "${universalIdentifier}" is declared more than once`,
      );
    }

    seenUniversalIdentifiers.add(universalIdentifier);
  }

  return validRequiredApplications;
};
