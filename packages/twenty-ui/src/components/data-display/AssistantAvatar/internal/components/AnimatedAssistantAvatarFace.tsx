import { clsx } from 'clsx';

import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import sleepSymbol from '../assets/sleep-symbol.svg?url';
import { ASSISTANT_AVATAR_FACE_ASSET_BY_FACE } from '../constants/assistantAvatarFaceAssetByFace.constant';

import styles from './AnimatedAssistantAvatarFace.module.scss';
import { AssistantAvatarLayer } from './AssistantAvatarLayer';

type AnimatedAssistantAvatarFaceProps = {
  face: AssistantAvatarFace;
};

export const AnimatedAssistantAvatarFace = ({
  face,
}: AnimatedAssistantAvatarFaceProps) => {
  const eyeAsset =
    ASSISTANT_AVATAR_FACE_ASSET_BY_FACE[face === 'wink' ? 'default' : face];

  return (
    <span aria-hidden="true" className={styles.root} data-face={face}>
      <AssistantAvatarLayer
        image={eyeAsset}
        className={clsx(styles.eye, styles.leftEye)}
      />
      <AssistantAvatarLayer
        image={eyeAsset}
        className={clsx(styles.eye, styles.rightEye)}
      />
      {face === 'wink' && (
        <AssistantAvatarLayer
          image={ASSISTANT_AVATAR_FACE_ASSET_BY_FACE.wink}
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
