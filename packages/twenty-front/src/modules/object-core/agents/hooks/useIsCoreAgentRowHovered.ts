import { useEffect, useRef, useState } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

export const useIsCoreAgentRowHovered = (isEnabled: boolean) => {
  const avatarRef = useRef<HTMLSpanElement>(null);
  const [isRowHovered, setIsRowHovered] = useState(false);

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    const row = avatarRef.current?.closest<HTMLElement>(
      doNotTranslate('[data-table-row], .navigation-drawer-item'),
    );
    if (!isDefined(row)) {
      return;
    }

    const enter = (event: PointerEvent) =>
      setIsRowHovered(event.pointerType !== 'touch');
    const leave = () => setIsRowHovered(false);
    setIsRowHovered(
      window.matchMedia(doNotTranslate('(hover: hover)')).matches &&
        row.matches(':hover'),
    );
    row.addEventListener('pointerenter', enter);
    row.addEventListener('pointerleave', leave);
    return () => {
      row.removeEventListener('pointerenter', enter);
      row.removeEventListener('pointerleave', leave);
    };
  }, [isEnabled]);

  return { avatarRef, isRowHovered };
};
