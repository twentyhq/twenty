import { useState } from 'react';
import { ASSISTANT_AVATAR_FACE_ASSET_BY_FACE } from '../constants/assistantAvatarFaceAssetByFace.constant';
import { AssistantAvatarLayer } from './AssistantAvatarLayer';
import styles from './AssistantAvatarActivityFace.module.scss';

const IDLE_FACES = ['happy', 'wink', 'surprised', 'sleepy', 'love'] as const;

export const AssistantAvatarActivityFace = () => {
  const [idleFaceIndex, setIdleFaceIndex] = useState(0);
  const idleFace = IDLE_FACES[idleFaceIndex] ?? 'happy';

  return (
    <span aria-hidden="true" className={styles.root}>
      <span
        className={styles.idle}
        onAnimationIteration={() =>
          setIdleFaceIndex((index) => (index + 1) % IDLE_FACES.length)
        }
      >
        <AssistantAvatarLayer
          image={ASSISTANT_AVATAR_FACE_ASSET_BY_FACE[idleFace]}
          className={styles.eyes}
        />
      </span>
      <span className={styles.thinking}>
        <AssistantAvatarLayer
          image={ASSISTANT_AVATAR_FACE_ASSET_BY_FACE.default}
          className={styles.eyes}
        />
      </span>
      <span className={styles.working}>
        <AssistantAvatarLayer
          image={ASSISTANT_AVATAR_FACE_ASSET_BY_FACE.default}
          className={styles.eyes}
        />
        <AssistantAvatarLayer
          image={ASSISTANT_AVATAR_FACE_ASSET_BY_FACE.default}
          className={styles.eyes}
        />
      </span>
    </span>
  );
};
