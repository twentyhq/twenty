import { clsx } from 'clsx';
import { type CSSProperties } from 'react';

import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import styles from './AssistantAvatarLayer.module.scss';

// Each expression occupies five pitch rows in the Blender pose sheet.
const POSE_ROW = {
  default: '0',
  happy: '5',
  wink: '10',
  surprised: 'var(--assistant-avatar-surprised-row, 15)',
  sleepy: '20',
  love: 'var(--assistant-avatar-love-row, 25)',
  left: '40',
  right: '45',
} as const;

type AssistantAvatarLayerProps = {
  className?: string;
  image: string;
  pose?: AssistantAvatarFace | 'left' | 'right';
};

export const AssistantAvatarLayer = ({
  className,
  image,
  pose,
}: AssistantAvatarLayerProps) => {
  const style: CSSProperties &
    Record<'--front-eye-image', string> &
    Partial<Record<'--expression-row', string>> = {
    '--front-eye-image': `url("${image}")`,
    ...(pose && { '--expression-row': POSE_ROW[pose] }),
  };

  return (
    <span
      aria-hidden="true"
      className={clsx(styles.layer, pose && styles.projected, className)}
      style={style}
    />
  );
};
