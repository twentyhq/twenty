import { styled } from '@linaria/react';
import { type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { SettingsPreviewSlotContext } from '@/settings/contexts/SettingsPreviewSlotContext';

const StyledPreviewSlot = styled.div`
  &:empty {
    display: none;
  }
`;

type SettingsPreviewSlotProviderProps = {
  children: ReactNode;
};

export const SettingsPreviewSlotProvider = ({
  children,
}: SettingsPreviewSlotProviderProps) => {
  const [previewSlotElement, setPreviewSlotElement] =
    useState<HTMLDivElement | null>(null);

  return (
    <SettingsPreviewSlotContext.Provider value={previewSlotElement}>
      <StyledPreviewSlot ref={setPreviewSlotElement} />
      {isDefined(previewSlotElement) && children}
    </SettingsPreviewSlotContext.Provider>
  );
};
