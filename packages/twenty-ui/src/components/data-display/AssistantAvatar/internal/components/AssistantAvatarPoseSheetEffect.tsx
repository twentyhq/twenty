import { useEffect } from 'react';

import { loadAssistantAvatarPoseSheet } from '../loadAssistantAvatarPoseSheet';

type AssistantAvatarPoseSheetEffectProps = {
  path: string;
  onLoad: () => void;
};

export const AssistantAvatarPoseSheetEffect = ({
  path,
  onLoad,
}: AssistantAvatarPoseSheetEffectProps) => {
  useEffect(() => {
    let isCurrent = true;
    void loadAssistantAvatarPoseSheet(path).then((isLoaded) => {
      if (isCurrent && isLoaded) {
        onLoad();
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [path, onLoad]);

  return null;
};
