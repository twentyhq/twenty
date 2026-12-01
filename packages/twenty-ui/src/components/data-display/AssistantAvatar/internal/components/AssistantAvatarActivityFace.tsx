import { useLayoutEffect, useRef } from 'react';

import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import { AssistantAvatarLayer } from './AssistantAvatarLayer';
import styles from './AssistantAvatarActivityFace.module.scss';

type AssistantAvatarActivityFaceProps = {
  idleFace: AssistantAvatarFace;
  eyesClosed?: boolean;
  isPulsing: boolean;
  faceAssets: Record<AssistantAvatarFace, string>;
};

export const AssistantAvatarActivityFace = ({
  faceAssets,
  idleFace,
  eyesClosed,
  isPulsing,
}: AssistantAvatarActivityFaceProps) => {
  const workingEyesRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!isPulsing || !workingEyesRef.current) return;

    // The pending and streamed headers mount separately. Anchor both eye pulses
    // to the document clock so replacing the header preserves their phase.
    for (const eye of Array.from(workingEyesRef.current.children)) {
      for (const animation of eye.getAnimations()) {
        animation.startTime = 0;
      }
    }
  }, [isPulsing]);

  return (
    <span aria-hidden="true" className={styles.root}>
      <span className={styles.idle} data-eyes-closed={eyesClosed || undefined}>
        <AssistantAvatarLayer
          pose={idleFace}
          image={faceAssets[idleFace]}
          className={styles.eyes}
        />
      </span>
      <span ref={workingEyesRef} className={styles.working}>
        <AssistantAvatarLayer
          pose="left"
          image={faceAssets.default}
          className={styles.eyes}
        />
        <AssistantAvatarLayer
          pose="right"
          image={faceAssets.default}
          className={styles.eyes}
        />
      </span>
    </span>
  );
};
