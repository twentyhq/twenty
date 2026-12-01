import { clsx } from 'clsx';

import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import sleepSymbol from '../assets/sleep-symbol.svg?url';

import styles from './AnimatedAssistantAvatarFace.module.scss';
import { AssistantAvatarLayer } from './AssistantAvatarLayer';

type AnimatedAssistantAvatarFaceProps = {
  face: AssistantAvatarFace;
  faceAssets: Record<AssistantAvatarFace, string>;
};

export const AnimatedAssistantAvatarFace = ({
  face,
  faceAssets,
}: AnimatedAssistantAvatarFaceProps) => {
  if (face === 'curious' || face === 'playful') {
    return (
      <span aria-hidden="true" className={styles.root} data-face={face}>
        <AssistantAvatarLayer
          faceAssets={faceAssets}
          pose={face}
          className={styles.eye}
        />
      </span>
    );
  }
  const eyeFace = face === 'wink' ? 'default' : face;

  return (
    <span aria-hidden="true" className={styles.root} data-face={face}>
      <AssistantAvatarLayer
        faceAssets={faceAssets}
        pose={eyeFace}
        className={clsx(styles.eye, styles.leftEye)}
      />
      <AssistantAvatarLayer
        faceAssets={faceAssets}
        pose={eyeFace}
        className={clsx(styles.eye, styles.rightEye)}
      />
      {face === 'wink' && (
        <AssistantAvatarLayer
          faceAssets={faceAssets}
          pose="wink"
          className={styles.wink}
        />
      )}
      {face === 'sleepy' && (
        <span
          className={styles.sleepSymbol}
          style={{ maskImage: `url("${sleepSymbol}")` }}
        />
      )}
    </span>
  );
};
