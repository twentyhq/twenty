import { type RefObject, useLayoutEffect } from 'react';
import { useDropdownPage } from 'twenty-ui/components/navigation';

type ChartDashboardDateFilterCreateFormFocusEffectProps = {
  nameInputRef: RefObject<HTMLInputElement | null>;
};

export const ChartDashboardDateFilterCreateFormFocusEffect = ({
  nameInputRef,
}: ChartDashboardDateFilterCreateFormFocusEffectProps) => {
  const { isActive } = useDropdownPage();

  useLayoutEffect(() => {
    if (!isActive) {
      return;
    }

    // The dropdown page focuses its Back button first, so focus the name after it.
    const frame = requestAnimationFrame(() => {
      nameInputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [isActive, nameInputRef]);

  return null;
};
