import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type CSSProperties, useLayoutEffect, useState } from 'react';

import { themeCssVariables } from '@ui/theme/themeCssVariables';
import { useThemeColorScheme } from '@ui/theme/useThemeColorScheme';

import { useMediaQuery } from '@ui/utilities/responsive/hooks/useMediaQuery';

import styles from './AssistantAvatar.module.scss';
import { AssistantAvatarActivityFace } from './internal/components/AssistantAvatarActivityFace';
import { AnimatedAssistantAvatarFace } from './internal/components/AnimatedAssistantAvatarFace';
import { AssistantAvatarLayer } from './internal/components/AssistantAvatarLayer';
import { ASSISTANT_AVATAR_BODY_ASSET_BY_SHAPE } from './internal/constants/assistantAvatarBodyAssetByShape.constant';
import {
  ASSISTANT_AVATAR_FACE_ASSET_BY_FACE,
  SMALL_ASSISTANT_AVATAR_FACE_ASSET_BY_FACE,
} from './internal/constants/assistantAvatarFaceAssetByFace.constant';
import { useAssistantAvatarIdleGesture } from './internal/useAssistantAvatarIdleGesture';
import { useAssistantAvatarPoseImage } from './internal/useAssistantAvatarPoseImage';
import { useAssistantAvatarPointerTracking } from './internal/useAssistantAvatarPointerTracking';
import { type AssistantAvatarProps } from './types/AssistantAvatarProps';

export const AssistantAvatar = ({
  shape = 'circle',
  color = 'blue',
  face = 'default',
  size = 24,
  isAnimated = false,
  followsPointer = false,
  ref,
  activity,
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-hidden': ariaHidden,
  ...props
}: AssistantAvatarProps) => {
  const avatarRef = useAssistantAvatarPointerTracking(Boolean(followsPointer));
  const mergedRef = useMergedRefs(avatarRef, ref);
  useLayoutEffect(() => {
    const avatar = avatarRef.current;
    const initialActivity = avatar?.dataset.activity;
    if (initialActivity !== 'thinking' && initialActivity !== 'working') {
      return;
    }
    // The pending header and streamed message mount separately. Start both at the same pose.
    const time = avatar?.ownerDocument.timeline?.currentTime;
    if (typeof time === 'number') {
      avatar?.style.setProperty('--assistant-avatar-head-delay', `${-time}ms`);
    }
  }, [avatarRef]);
  const isActive = activity !== undefined && activity !== 'static';
  const [hasBeenActive, setHasBeenActive] = useState(isActive);
  if (isActive && !hasBeenActive) {
    setHasBeenActive(true);
  }
  // Keep the loaded layers through the return to rest, even on a quick re-entry.
  const hasTurnFrames =
    (activity !== undefined && hasBeenActive) || followsPointer;
  const allowsMotion = useMediaQuery('(prefers-reduced-motion: no-preference)');
  const poseImage = useAssistantAvatarPoseImage(
    shape,
    Boolean(hasTurnFrames) && allowsMotion,
  );
  const idlePose = useAssistantAvatarIdleGesture(
    face,
    activity === 'idle' && allowsMotion,
  );
  const isDark = useThemeColorScheme() === 'dark';
  const hasAccessibleName =
    isNonEmptyString(ariaLabel) || isNonEmptyString(ariaLabelledBy);
  const isBrightPalette = color === 'sky' || color === 'yellow';
  const faceShade = isBrightPalette ? 11 : 10;
  const faceAssets =
    size <= 16
      ? SMALL_ASSISTANT_AVATAR_FACE_ASSET_BY_FACE
      : ASSISTANT_AVATAR_FACE_ASSET_BY_FACE;
  const body = ASSISTANT_AVATAR_BODY_ASSET_BY_SHAPE[shape];
  const avatarStyle: CSSProperties &
    Record<`--assistant-avatar-${string}`, string> = {
    '--assistant-avatar-idle-turn': String(idlePose.turn ?? 0),
    '--assistant-avatar-idle-pitch': `${idlePose.pitch ?? 0}deg`,
    '--assistant-avatar-body-color':
      themeCssVariables.color[`${color}${isDark ? 5 : 4}`],
    '--assistant-avatar-shade-color':
      themeCssVariables.color[`${color}${isDark ? 3 : 8}`],
    '--assistant-avatar-body-image': `url("${body.image}")`,
    ...(poseImage && {
      '--assistant-avatar-eye-depth-x': String(body.eyeDepthX),
      '--assistant-avatar-eye-depth-y': String(body.eyeDepthY),
      '--assistant-avatar-turn-image': `url("${poseImage}")`,
    }),
    '--assistant-avatar-face-color':
      themeCssVariables.color[`${color}${faceShade}`],
    width: size,
    height: size,
    ...style,
  };

  return (
    <span
      // oxlint-disable-next-line react/jsx-props-no-spreading
      {...props}
      ref={mergedRef}
      className={clsx(styles.root, poseImage && styles.turns, className)}
      style={avatarStyle}
      data-shape={shape}
      data-color={color}
      data-face={face}
      data-size={size}
      data-eyes-lead={followsPointer === 'eyes-first' || undefined}
      data-activity={activity}
      data-animated={activity ? activity !== 'static' : isAnimated}
      role={hasAccessibleName ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-hidden={ariaHidden ?? (hasAccessibleName ? undefined : true)}
    >
      <span aria-hidden="true" className={styles.body} />
      <AssistantAvatarLayer
        image={faceAssets[face]}
        pose={face}
        className={styles.face}
      />
      {activity && hasBeenActive && (
        <AssistantAvatarActivityFace
          faceAssets={faceAssets}
          idleFace={idlePose.expression ?? face}
          eyesClosed={idlePose.eyesClosed}
          isPulsing={
            allowsMotion && (activity === 'thinking' || activity === 'working')
          }
        />
      )}
      {!activity && isAnimated && (
        <AnimatedAssistantAvatarFace
          key={face}
          face={face}
          faceAssets={faceAssets}
        />
      )}
    </span>
  );
};
