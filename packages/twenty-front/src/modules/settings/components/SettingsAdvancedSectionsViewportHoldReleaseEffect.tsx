import { type RefObject, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { releaseViewportHold } from '@/settings/utils/holdElementInViewport';

type SettingsAdvancedSectionsViewportHoldReleaseEffectProps = {
  triggerRef: RefObject<HTMLButtonElement | null>;
};

export const SettingsAdvancedSectionsViewportHoldReleaseEffect = ({
  triggerRef,
}: SettingsAdvancedSectionsViewportHoldReleaseEffectProps) => {
  useEffect(() => {
    const trigger = triggerRef.current;

    return () => {
      if (isDefined(trigger)) {
        releaseViewportHold(trigger);
      }
    };
  }, [triggerRef]);

  return null;
};
