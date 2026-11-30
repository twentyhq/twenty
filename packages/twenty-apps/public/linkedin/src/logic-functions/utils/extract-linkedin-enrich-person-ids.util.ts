import { isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

type PersonReference = string | { id?: string | null } | null | undefined;

const getPersonId = (person: PersonReference): string | null | undefined => {
  if (isString(person)) {
    return person;
  }

  return isDefined(person) ? person.id : undefined;
};

export const extractLinkedinEnrichPersonIds = (
  people: PersonReference | PersonReference[],
): string[] =>
  (Array.isArray(people) ? people : [people])
    .map(getPersonId)
    .filter(isNonEmptyString);
