import { isNull } from '@sniptt/guards';
import { type UniversalTriggerSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

// A reference to a deleted object or field is null; such a trigger must never fire
export const isTriggerDatabaseEventSettingsResolved = ({
  objectMetadataUniversalIdentifier,
  watchedFieldMetadataUniversalIdentifiers,
}: Pick<
  UniversalTriggerSettings<'DATABASE_EVENT'>,
  | 'objectMetadataUniversalIdentifier'
  | 'watchedFieldMetadataUniversalIdentifiers'
>): boolean =>
  !isNull(objectMetadataUniversalIdentifier) &&
  (watchedFieldMetadataUniversalIdentifiers ?? []).every(isDefined);
