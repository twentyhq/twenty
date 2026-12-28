import { isArray, isNonEmptyString } from '@sniptt/guards';
import semver from 'semver';
import {
  type InstalledApplicationManifest,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  isDefined,
  isNonEmptyArray,
  isPlainObject,
  isValidUuid,
} from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

type DeclaredInstalledApplication = Pick<
  InstalledApplicationManifest,
  'universalIdentifier' | 'version'
>;

const throwInvalidInput = (message: string): never => {
  throw new ApplicationException(
    doNotTranslate(message),
    ApplicationExceptionCode.INVALID_INPUT,
  );
};

const toInstalledApplicationOrThrow = (
  installedApplication: unknown,
): DeclaredInstalledApplication => {
  if (!isPlainObject(installedApplication)) {
    return throwInvalidInput(
      'Each installed application must be an object with a universalIdentifier',
    );
  }

  const { universalIdentifier, version } = installedApplication;

  if (
    !isNonEmptyString(universalIdentifier) ||
    !isValidUuid(universalIdentifier)
  ) {
    return throwInvalidInput(
      `Installed application ${JSON.stringify(universalIdentifier)} must be identified by a UUID`,
    );
  }

  if (!isDefined(version)) {
    return { universalIdentifier: universalIdentifier.toLowerCase() };
  }

  if (!isNonEmptyString(version) || !isDefined(semver.valid(version))) {
    return throwInvalidInput(
      `Installed application "${universalIdentifier}" has an invalid version: ${JSON.stringify(version)}`,
    );
  }

  return { universalIdentifier: universalIdentifier.toLowerCase(), version };
};

export const toInstalledApplicationsOrThrow = ({
  installedApplications,
  applicationUniversalIdentifier,
  isWorkspaceCustomApplication,
}: {
  installedApplications: unknown;
  applicationUniversalIdentifier: string;
  isWorkspaceCustomApplication: boolean;
}): DeclaredInstalledApplication[] => {
  if (!isDefined(installedApplications)) {
    return [];
  }

  if (!isArray(installedApplications)) {
    return throwInvalidInput('installedApplications must be an array');
  }

  if (!isNonEmptyArray(installedApplications)) {
    return [];
  }

  if (!isWorkspaceCustomApplication) {
    return throwInvalidInput(
      'Only the workspace custom application can declare installed applications',
    );
  }

  const validInstalledApplications = installedApplications.map(
    toInstalledApplicationOrThrow,
  );
  const seenUniversalIdentifiers = new Set<string>();

  for (const { universalIdentifier } of validInstalledApplications) {
    if (
      universalIdentifier === applicationUniversalIdentifier.toLowerCase() ||
      universalIdentifier === TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
    ) {
      throwInvalidInput(
        `Application "${universalIdentifier}" is part of every workspace and cannot be declared as installed`,
      );
    }

    if (seenUniversalIdentifiers.has(universalIdentifier)) {
      throwInvalidInput(
        `Installed application "${universalIdentifier}" is declared more than once`,
      );
    }

    seenUniversalIdentifiers.add(universalIdentifier);
  }

  return validInstalledApplications;
};
