import { styled } from '@linaria/react';
import { type ReactNode, useState } from 'react';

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
      {children}
    </SettingsPreviewSlotContext.Provider>
  );
};
