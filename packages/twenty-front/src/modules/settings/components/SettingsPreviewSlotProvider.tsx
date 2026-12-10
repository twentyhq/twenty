import { type ReactNode, useState } from 'react';

import { SettingsPreviewSlot } from '@/settings/components/SettingsPreviewSlot';
import { SettingsPreviewSlotContext } from '@/settings/contexts/SettingsPreviewSlotContext';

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
      <SettingsPreviewSlot onSlotElementChange={setPreviewSlotElement} />
      {children}
    </SettingsPreviewSlotContext.Provider>
  );
};
