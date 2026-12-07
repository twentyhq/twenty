import { useEffect } from 'react';

import { isDefined } from '@ui/utilities/utils/isDefined';

import { loadAssistantAvatarPoseSheet } from '../loadAssistantAvatarPoseSheet';
import { type AssistantAvatarLoadedPoseSheet } from '../types/AssistantAvatarLoadedPoseSheet';

type AssistantAvatarPoseSheetEffectProps = {
  path: string;
  onLoad: (poseSheet: AssistantAvatarLoadedPoseSheet) => void;
};

export const AssistantAvatarPoseSheetEffect = ({
  path,
  onLoad,
}: AssistantAvatarPoseSheetEffectProps) => {
  useEffect(() => {
    let isCurrent = true;
    void loadAssistantAvatarPoseSheet(path).then((url) => {
      if (isCurrent && isDefined(url)) {
        onLoad({ path, url });
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [path, onLoad]);

  return null;
};
