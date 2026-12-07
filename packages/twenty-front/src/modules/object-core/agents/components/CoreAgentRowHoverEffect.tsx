import { useEffect } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

type CoreAgentRowHoverEffectProps = {
  avatar: HTMLElement;
  onRowHoverChange: (isRowHovered: boolean) => void;
};

export const CoreAgentRowHoverEffect = ({
  avatar,
  onRowHoverChange,
}: CoreAgentRowHoverEffectProps) => {
  useEffect(() => {
    const row = avatar.closest<HTMLElement>(
      doNotTranslate('[data-table-row], .navigation-drawer-item'),
    );
    if (!isDefined(row)) {
      return;
    }

    const enter = (event: PointerEvent) =>
      onRowHoverChange(event.pointerType !== 'touch');
    const leave = () => onRowHoverChange(false);
    onRowHoverChange(
      window.matchMedia(doNotTranslate('(hover: hover)')).matches &&
        row.matches(':hover'),
    );
    row.addEventListener('pointerenter', enter);
    row.addEventListener('pointerleave', leave);
    return () => {
      row.removeEventListener('pointerenter', enter);
      row.removeEventListener('pointerleave', leave);
    };
  }, [avatar, onRowHoverChange]);

  return null;
};
