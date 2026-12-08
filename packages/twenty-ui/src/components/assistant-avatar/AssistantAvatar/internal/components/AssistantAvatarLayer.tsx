import { clsx } from 'clsx';
import { type CSSProperties } from 'react';

import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import styles from './AssistantAvatarLayer.module.scss';

const POSE_ROW = {
  default: '0',
  happy: '5',
  wink: '10',
  surprised: doNotTranslate('var(--assistant-avatar-surprised-row, 15)'),
  sleepy: '20',
  love: doNotTranslate('var(--assistant-avatar-love-row, 25)'),
  left: doNotTranslate('var(--assistant-avatar-left-row, 30)'),
  right: doNotTranslate('var(--assistant-avatar-right-row, 35)'),
} as const;

type AssistantAvatarFaceAsset = Exclude<
  AssistantAvatarFace,
  'curious' | 'playful'
>;

type AssistantAvatarLayerProps = {
  className?: string;
  face: AssistantAvatarFace | 'left' | 'right';
  isSmall: boolean;
};

export const AssistantAvatarLayer = ({
  className,
  face,
  isSmall,
}: AssistantAvatarLayerProps) => {
  const renderLayer = ({
    asset,
    row,
    eye,
  }: {
    asset: AssistantAvatarFaceAsset;
    row: keyof typeof POSE_ROW;
    eye?: 'left' | 'right';
  }) => {
    const hasSmallAsset = asset === 'love' || asset === 'surprised';
    const style: CSSProperties & Record<'--expression-row', string> = {
      '--expression-row': POSE_ROW[row],
      ...(isDefined(eye) && {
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
        data-face-asset={isSmall && hasSmallAsset ? `${asset}-small` : asset}
        style={style}
      />
    );
  };

  if (face === 'curious') {
    return (
      <>
        {renderLayer({ asset: 'default', row: 'default', eye: 'left' })}
        {renderLayer({ asset: 'surprised', row: 'surprised', eye: 'right' })}
      </>
    );
  }
  if (face === 'playful') {
    return (
      <>
        {renderLayer({ asset: 'happy', row: 'happy', eye: 'left' })}
        {renderLayer({ asset: 'love', row: 'love', eye: 'right' })}
      </>
    );
  }
  if (face === 'left' || face === 'right') {
    return renderLayer({ asset: 'default', row: face });
  }
  return renderLayer({ asset: face, row: face });
};
