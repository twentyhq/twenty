import { isArray, isBoolean, isNonEmptyString, isString } from '@sniptt/guards';
import { MetadataSchema } from 'twenty-client-sdk/metadata';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type InstalledApplicationChange } from '@/app/deployment/types/installed-application-change.type';

export const isInstalledApplicationChange = (
  value: unknown,
): value is InstalledApplicationChange =>
  isPlainObject(value) &&
  isString(value.type) &&
  value.type in MetadataSchema.enumInstalledApplicationChangeType &&
  isNonEmptyString(value.universalIdentifier) &&
  isString(value.name) &&
  (!isDefined(value.currentVersion) || isString(value.currentVersion)) &&
  (!isDefined(value.targetVersion) || isString(value.targetVersion)) &&
  isArray(value.requestedCapabilities) &&
  value.requestedCapabilities.every(isString) &&
  isArray(value.requestedIframeMediaPermissions) &&
  value.requestedIframeMediaPermissions.every(
    (permission) =>
      isPlainObject(permission) &&
      isString(permission.origin) &&
      isBoolean(permission.microphone) &&
      isBoolean(permission.camera),
  );
