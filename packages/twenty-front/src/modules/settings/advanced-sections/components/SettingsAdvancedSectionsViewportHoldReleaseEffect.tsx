import { useEffect } from 'react';

type SettingsAdvancedSectionsViewportHoldReleaseEffectProps = {
  releaseViewportHold?: () => void;
};

export const SettingsAdvancedSectionsViewportHoldReleaseEffect = ({
  releaseViewportHold,
}: SettingsAdvancedSectionsViewportHoldReleaseEffectProps) => {
  useEffect(() => releaseViewportHold, [releaseViewportHold]);

  return null;
};
