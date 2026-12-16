import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';

// TODO: have a better clearable settings in metadata ?
// We might want to define what's clearable in the metadata
// Instead of passing it in the context
// See: https://github.com/twentyhq/twenty/issues/4403
export const useIsFieldClearable = (): boolean => {
  const { clearable, isLabelIdentifier } = useContext(FieldContext);

  const fieldCanBeCleared =
    !isLabelIdentifier && (!isDefined(clearable) || clearable);

  return fieldCanBeCleared;
};
