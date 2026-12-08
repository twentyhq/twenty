import { useEffect } from 'react';

type PageTitleMountEffectProps = {
  setIsMounted: (isMounted: boolean) => void;
};

export const PageTitleMountEffect = ({
  setIsMounted,
}: PageTitleMountEffectProps) => {
  useEffect(() => {
    setIsMounted(true);
  }, [setIsMounted]);

  return null;
};
