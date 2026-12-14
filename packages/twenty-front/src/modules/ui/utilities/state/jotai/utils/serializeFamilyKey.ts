import { isString } from '@sniptt/guards';
import { sortKeysDeeply } from 'twenty-shared/utils';

export const serializeFamilyKey = (familyKey: unknown): string =>
  isString(familyKey) ? familyKey : JSON.stringify(sortKeysDeeply(familyKey));
