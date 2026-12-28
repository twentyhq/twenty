import semver from 'semver';
import {
  INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isNonEmptyArray, isValidUuid } from 'twenty-shared/utils';

import { type DeclaredInstalledApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/declared-installed-application.input';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type DeclaredInstalledApplication } from 'src/engine/core-modules/application/types/declared-installed-application.type';

const throwInvalidInput = (message: string): never => {
  throw new ApplicationException(
    doNotTranslate(message),
    ApplicationExceptionCode.INVALID_INPUT,
  );
};

const toInstalledApplicationOrThrow = ({
  universalIdentifier,
  version,
}: DeclaredInstalledApplicationInput): DeclaredInstalledApplication => {
  if (!isValidUuid(universalIdentifier)) {
    return throwInvalidInput(
      `Installed application ${JSON.stringify(universalIdentifier)} must be identified by a UUID`,
    );
  }

  if (!isDefined(version)) {
    return { universalIdentifier: universalIdentifier.toLowerCase() };
  }

  if (version === INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION) {
    return {
      universalIdentifier: universalIdentifier.toLowerCase(),
      shouldAutoUpgrade: true,
    };
  }

  if (!isDefined(semver.valid(version))) {
    return throwInvalidInput(
      `Installed application "${universalIdentifier}" has an invalid version: ${JSON.stringify(version)}. Use an exact version or "${INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION}"`,
    );
  }

  return {
    universalIdentifier: universalIdentifier.toLowerCase(),
    version,
    shouldAutoUpgrade: false,
  };
};

export const toInstalledApplicationsOrThrow = ({
  installedApplications,
  applicationUniversalIdentifier,
  isWorkspaceCustomApplication,
}: {
  installedApplications: DeclaredInstalledApplicationInput[];
  applicationUniversalIdentifier: string;
  isWorkspaceCustomApplication: boolean;
}): DeclaredInstalledApplication[] => {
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
