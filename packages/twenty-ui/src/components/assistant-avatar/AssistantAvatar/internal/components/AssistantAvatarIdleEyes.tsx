import { useId } from 'react';

import { ASSISTANT_AVATAR_EYE_PATHS } from '../constants/assistantAvatarEyePaths.constant';
import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import styles from './AssistantAvatarIdleEyes.module.scss';

type AssistantAvatarIdleEyesProps = {
  face: AssistantAvatarFace;
  isSmall: boolean;
};

const getEyePaths = ({ face, isSmall }: AssistantAvatarIdleEyesProps) => {
  const paths = ASSISTANT_AVATAR_EYE_PATHS;
  const surprised = isSmall ? paths.surprisedSmall : paths.surprised;
  const love = isSmall ? paths.loveSmall : paths.love;

  switch (face) {
    case 'curious':
      return { left: paths.default.left, right: surprised.right };
    case 'playful':
      return { left: paths.happy.left, right: love.right };
    case 'wink':
      return { left: paths.default.left, right: paths.winkRight };
    case 'love':
      return love;
    case 'surprised':
      return surprised;
    default:
      return paths[face];
  }
};

export const AssistantAvatarIdleEyes = ({
  face,
  isSmall,
}: AssistantAvatarIdleEyesProps) => {
  const gradientId = useId();
  const { left, right } = getEyePaths({ face, isSmall });

  return (
    <svg
      aria-hidden="true"
      className={styles.eyes}
      viewBox="0 0 128 128"
      fill={`url(#${gradientId})`}
    >
      <defs>
        <linearGradient id={gradientId} x1="35%" y1="0%" x2="65%" y2="100%">
          <stop className={styles.highlight} />
          <stop offset="52%" />
          <stop offset="100%" className={styles.shade} />
        </linearGradient>
      </defs>
      <path d={left} />
      <path d={right} />
    </svg>
  );
};
