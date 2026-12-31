import { useStore } from 'jotai';
import { useContext, useEffect } from 'react';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { avatarFieldInputHeldColorsState } from '@/object-record/record-field/ui/states/avatarFieldInputHeldColorsState';

export const AvatarFieldInputHeldColorsCleanupEffect = () => {
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const store = useStore();
  const fieldName = fieldDefinition.metadata.fieldName;

  useEffect(() => {
    return () => {
      store.set(
        avatarFieldInputHeldColorsState.atomFamily({ recordId, fieldName }),
        {},
      );
    };
  }, [store, recordId, fieldName]);

  return null;
};
