import { clsx } from 'clsx';
import { type CSSProperties } from 'react';

import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import styles from './AssistantAvatarLayer.module.scss';

// Each expression occupies five pitch rows in the Blender pose sheet.
const POSE_ROW = {
  default: '0',
  happy: '5',
  wink: '10',
  surprised: doNotTranslate('var(--assistant-avatar-surprised-row, 15)'),
  sleepy: '20',
  love: doNotTranslate('var(--assistant-avatar-love-row, 25)'),
  left: '40',
  right: '45',
} as const;

type AssistantAvatarLayerProps = {
  className?: string;
  faceAssets: Record<AssistantAvatarFace, string>;
  pose: AssistantAvatarFace | 'left' | 'right';
};

export const AssistantAvatarLayer = ({
  className,
  faceAssets,
  pose,
}: AssistantAvatarLayerProps) => {
  const renderLayer = (
    asset: string,
    row: keyof typeof POSE_ROW,
    eye?: 'left' | 'right',
  ) => {
    const style: CSSProperties &
      Record<'--front-eye-image', string> &
      Record<'--expression-row', string> = {
      '--front-eye-image': `url("${asset}")`,
      '--expression-row': POSE_ROW[row],
      ...(eye && {
        clipPath: doNotTranslate(
          eye === 'left'
            ? 'inset(0 calc(100% - var(--pose-midline, 50%)) 0 0)'
            : 'inset(0 0 0 var(--pose-midline, 50%))',
        ),
      }),
    };
    return (
      <span
        aria-hidden="true"
        className={clsx(styles.layer, styles.projected, className)}
        style={style}
      />
    );
  };

  if (pose === 'curious' || pose === 'playful') {
    return (
      <>
        {renderLayer(
          faceAssets[pose],
          pose === 'curious' ? 'default' : 'happy',
          'left',
        )}
        {pose === 'curious'
          ? renderLayer(faceAssets.surprised, 'surprised', 'right')
          : renderLayer(faceAssets.love, 'love', 'right')}
      </>
    );
  }
  return renderLayer(
    faceAssets[pose === 'left' || pose === 'right' ? 'default' : pose],
    pose,
  );
};
