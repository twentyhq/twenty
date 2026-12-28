import { isArray, isString } from '@sniptt/guards';
import { type InstalledApplicationManifest } from 'twenty-shared/application';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

const isOptionalString = (value: unknown) =>
  !isDefined(value) || isString(value);

export const isInstalledApplications = (
  value: unknown,
): value is InstalledApplicationManifest[] =>
  isArray(value) &&
  value.every(
    (entry) =>
      isPlainObject(entry) &&
      isString(entry.universalIdentifier) &&
      isOptionalString(entry.name) &&
      isOptionalString(entry.version),
  );
