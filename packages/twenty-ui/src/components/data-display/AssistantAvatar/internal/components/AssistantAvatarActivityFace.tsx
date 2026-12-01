import { useLayoutEffect, useRef, useState } from 'react';

import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import { AssistantAvatarIdleEyes } from './AssistantAvatarIdleEyes';
import { AssistantAvatarLayer } from './AssistantAvatarLayer';
import styles from './AssistantAvatarActivityFace.module.scss';

type AssistantAvatarActivityFaceProps = {
  idleFace: AssistantAvatarFace;
  eyesClosed?: boolean;
  isPulsing: boolean;
  isSmall: boolean;
  faceAssets: Record<AssistantAvatarFace, string>;
};

export const AssistantAvatarActivityFace = ({
  faceAssets,
  idleFace,
  eyesClosed,
  isPulsing,
  isSmall,
}: AssistantAvatarActivityFaceProps) => {
  const busyEyesRef = useRef<HTMLSpanElement>(null);

  const [hasPulsed, setHasPulsed] = useState(isPulsing);
  if (isPulsing && !hasPulsed) {
    setHasPulsed(true);
  }

  useLayoutEffect(() => {
    if (!isPulsing || !busyEyesRef.current) return;

    // The pending and streamed headers mount separately. Anchor both eye pulses
    // to the document clock so replacing the header preserves their phase.
    for (const eye of Array.from(busyEyesRef.current.children)) {
      for (const animation of eye.getAnimations()) {
        animation.startTime = 0;
      }
    }
  }, [isPulsing]);

  return (
    <span aria-hidden="true" className={styles.root}>
      <span className={styles.idle} data-eyes-closed={eyesClosed || undefined}>
        <AssistantAvatarIdleEyes face={idleFace} isSmall={isSmall} />
      </span>
      {hasPulsed && (
        <span ref={busyEyesRef} className={styles.busy}>
          <AssistantAvatarLayer
            pose="left"
            faceAssets={faceAssets}
            className={styles.eyes}
          />
          <AssistantAvatarLayer
            pose="right"
            faceAssets={faceAssets}
            className={styles.eyes}
          />
        </span>
      )}
    </span>
  );
};
