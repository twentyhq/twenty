import { useState } from 'react';
import { type AssistantAvatarProps } from '../../types/AssistantAvatarProps';
import { ASSISTANT_AVATAR_FACE_ASSET_BY_FACE } from '../constants/assistantAvatarFaceAssetByFace.constant';
import { AssistantAvatarLayer } from './AssistantAvatarLayer';
import styles from './AssistantAvatarActivityFace.module.scss';

const IDLE_FACES = ['happy', 'wink', 'surprised', 'sleepy', 'love'] as const;

type AssistantAvatarActivityFaceProps = {
  activity: Exclude<AssistantAvatarProps['activity'], undefined | 'static'>;
};

export const AssistantAvatarActivityFace = ({
  activity,
}: AssistantAvatarActivityFaceProps) => {
  const [idleFaceIndex, setIdleFaceIndex] = useState(0);
  const image =
    ASSISTANT_AVATAR_FACE_ASSET_BY_FACE[
      activity === 'idle' ? (IDLE_FACES[idleFaceIndex] ?? 'happy') : 'default'
    ];

  return (
    <span
      aria-hidden="true"
      className={styles[activity]}
      onAnimationIteration={
        activity === 'idle'
          ? () => setIdleFaceIndex((index) => (index + 1) % IDLE_FACES.length)
          : undefined
      }
    >
      <AssistantAvatarLayer image={image} className={styles.eyes} />
      {activity === 'working' && (
        <AssistantAvatarLayer image={image} className={styles.eyes} />
      )}
    </span>
  );
};
