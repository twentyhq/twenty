import { isArray } from '@sniptt/guards';
import { isEmptyObject, isPlainObject } from 'twenty-shared/utils';

export const hasValidInboxThreadFilterShape = (filter: unknown): boolean => {
  if (!isPlainObject(filter)) {
    return false;
  }

  return Object.entries(filter).every(([key, condition]) => {
    if (key === 'and' || key === 'or') {
      return (
        isArray(condition) && condition.every(hasValidInboxThreadFilterShape)
      );
    }

    if (key === 'not') {
      return hasValidInboxThreadFilterShape(condition);
    }

    return isPlainObject(condition) && !isEmptyObject(condition);
  });
};
