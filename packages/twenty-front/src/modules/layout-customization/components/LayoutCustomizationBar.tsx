import { AnimatePresence } from 'framer-motion';

import { LayoutCustomizationBarContent } from '@/layout-customization/components/LayoutCustomizationBarContent';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type LayoutCustomizationBarProps = {
  gutter: number;
};

export const LayoutCustomizationBar = ({
  gutter,
}: LayoutCustomizationBarProps) => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  return (
    <AnimatePresence>
      {isLayoutCustomizationModeEnabled && (
        <LayoutCustomizationBarContent gutter={gutter} />
      )}
    </AnimatePresence>
  );
};
