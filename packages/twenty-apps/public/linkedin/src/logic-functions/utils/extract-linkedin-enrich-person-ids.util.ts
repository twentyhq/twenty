import { isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

type PersonReference = string | { id?: string | null } | null | undefined;

export const extractLinkedinEnrichPersonIds = (
  people: PersonReference | PersonReference[],
): string[] =>
  (Array.isArray(people) ? people : [people])
    .map((person) =>
      isString(person) ? person : isDefined(person) ? person.id : undefined,
    )
    .filter(isNonEmptyString);
