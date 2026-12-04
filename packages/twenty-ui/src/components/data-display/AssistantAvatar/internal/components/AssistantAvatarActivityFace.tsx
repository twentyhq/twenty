import { useState } from 'react';

import { isDefined } from '@ui/utilities/utils/isDefined';

import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import { AssistantAvatarBusyEyesEffect } from './AssistantAvatarBusyEyesEffect';
import { AssistantAvatarIdleEyes } from './AssistantAvatarIdleEyes';
import { AssistantAvatarLayer } from './AssistantAvatarLayer';
import styles from './AssistantAvatarActivityFace.module.scss';

type AssistantAvatarActivityFaceProps = {
  idleFace: AssistantAvatarFace;
  eyesClosed?: boolean;
  isPulsing: boolean;
  isSmall: boolean;
};

export const AssistantAvatarActivityFace = ({
  idleFace,
  eyesClosed,
  isPulsing,
  isSmall,
}: AssistantAvatarActivityFaceProps) => {
  const [hasPulsed, setHasPulsed] = useState(isPulsing);
  if (isPulsing && !hasPulsed) {
    setHasPulsed(true);
  }
  const [busyEyes, setBusyEyes] = useState<HTMLSpanElement | null>(null);

  return (
    <span aria-hidden="true" className={styles.root}>
      <span className={styles.idle} data-eyes-closed={eyesClosed || undefined}>
        <AssistantAvatarIdleEyes face={idleFace} isSmall={isSmall} />
      </span>
      {hasPulsed && (
        <span ref={setBusyEyes} className={styles.busy}>
          <AssistantAvatarLayer
            face="left"
            isSmall={isSmall}
            className={styles.eyes}
          />
          <AssistantAvatarLayer
            face="right"
            isSmall={isSmall}
            className={styles.eyes}
          />
        </span>
      )}
      {isPulsing && isDefined(busyEyes) && (
        <AssistantAvatarBusyEyesEffect busyEyes={busyEyes} />
      )}
    </span>
  );
};
