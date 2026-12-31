import { isRecordLayoutCustomizationEnabledSelector } from '@/layout-customization/states/isRecordLayoutCustomizationEnabledSelector';
import { PageLayoutEditModeProviderContext } from '@/page-layout/contexts/PageLayoutEditModeContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type ReactNode } from 'react';

type RecordPageLayoutEditModeProviderProps = {
  children: ReactNode;
};

export const RecordPageLayoutEditModeProvider = ({
  children,
}: RecordPageLayoutEditModeProviderProps) => {
  const isRecordLayoutCustomizationEnabled = useAtomStateValue(
    isRecordLayoutCustomizationEnabledSelector,
  );

  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';

  return (
    <PageLayoutEditModeProviderContext
      value={{
        isInEditMode: isRecordLayoutCustomizationEnabled && !isInSidePanel,
      }}
    >
      {children}
    </PageLayoutEditModeProviderContext>
  );
};
