import { type RefObject, useEffect } from 'react';

type NavigationMenuSectionVisibleItemLimitInputFocusEffectProps = {
  inputRef: RefObject<HTMLInputElement | null>;
};

export const NavigationMenuSectionVisibleItemLimitInputFocusEffect = ({
  inputRef,
}: NavigationMenuSectionVisibleItemLimitInputFocusEffectProps) => {
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [inputRef]);

  return null;
};
