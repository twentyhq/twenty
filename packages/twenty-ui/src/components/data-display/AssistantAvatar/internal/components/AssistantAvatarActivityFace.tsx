import { useState } from 'react';
import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import { AssistantAvatarLayer } from './AssistantAvatarLayer';
import styles from './AssistantAvatarActivityFace.module.scss';

const IDLE_FACES = ['happy', 'wink', 'surprised', 'sleepy', 'love'] as const;

type AssistantAvatarActivityFaceProps = {
  faceAssets: Record<AssistantAvatarFace, string>;
};

export const AssistantAvatarActivityFace = ({
  faceAssets,
}: AssistantAvatarActivityFaceProps) => {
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
          image={faceAssets[idleFace]}
          className={styles.eyes}
        />
      </span>
      <span className={styles.working}>
        <AssistantAvatarLayer
          image={faceAssets.default}
          className={styles.eyes}
        />
        <AssistantAvatarLayer
          image={faceAssets.default}
          className={styles.eyes}
        />
      </span>
    </span>
  );
};
