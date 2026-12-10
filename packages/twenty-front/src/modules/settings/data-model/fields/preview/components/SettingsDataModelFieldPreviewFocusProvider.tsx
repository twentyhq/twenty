import { type ReactNode } from 'react';

import { FieldFocusContext } from '@/object-record/record-field/ui/contexts/FieldFocusContext';

const PREVIEW_FIELD_FOCUS = {
  isFocused: true,
  setIsFocused: () => undefined,
};

type SettingsDataModelFieldPreviewFocusProviderProps = {
  children: ReactNode;
};

export const SettingsDataModelFieldPreviewFocusProvider = ({
  children,
}: SettingsDataModelFieldPreviewFocusProviderProps) => (
  <FieldFocusContext.Provider value={PREVIEW_FIELD_FOCUS}>
    {children}
  </FieldFocusContext.Provider>
);
