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
  const eyeFace = face === 'wink' ? 'default' : face;
  const eyeAsset = faceAssets[eyeFace];

  return (
    <span aria-hidden="true" className={styles.root} data-face={face}>
      <AssistantAvatarLayer
        image={eyeAsset}
        pose={eyeFace}
        className={clsx(styles.eye, styles.leftEye)}
      />
      <AssistantAvatarLayer
        image={eyeAsset}
        pose={eyeFace}
        className={clsx(styles.eye, styles.rightEye)}
      />
      {face === 'wink' && (
        <AssistantAvatarLayer
          image={faceAssets.wink}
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
