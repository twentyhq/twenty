import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useEffect } from 'react';
import { flushSync } from 'react-dom';

type DashboardWidgetLoadingEffectProps = {
  setShouldLoadAllWidgets: (shouldLoadAllWidgets: boolean) => void;
};

export const DashboardWidgetLoadingEffect = ({
  setShouldLoadAllWidgets,
}: DashboardWidgetLoadingEffectProps) => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();

  useEffect(() => {
    if (isPageLayoutInEditMode) {
      setShouldLoadAllWidgets(true);

      return;
    }

    const handleBeforePrint = () =>
      flushSync(() => setShouldLoadAllWidgets(true));

    window.addEventListener('beforeprint', handleBeforePrint);

    return () => window.removeEventListener('beforeprint', handleBeforePrint);
  }, [isPageLayoutInEditMode, setShouldLoadAllWidgets]);

  return null;
};
