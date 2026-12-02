import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';

import { themeCssVariables } from '@ui/theme/themeCssVariables';
import { useThemeColorScheme } from '@ui/theme/useThemeColorScheme';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

import { useMediaQuery } from '@ui/utilities/responsive/hooks/useMediaQuery';

import styles from './AssistantAvatar.module.scss';
import { AssistantAvatarActivityFace } from './internal/components/AssistantAvatarActivityFace';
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
  activity = isAnimated ? 'idle' : 'static',
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-hidden': ariaHidden,
  ...props
}: AssistantAvatarProps) => {
  const avatarRef = useAssistantAvatarPointerTracking(followsPointer);
  const mergedRef = useMergedRefs(avatarRef, ref);
  const isPulsing = activity === 'busy';
  const wasPulsingOnMount = useRef(isPulsing);
  useLayoutEffect(() => {
    const avatar = avatarRef.current;
    if (!avatar || !wasPulsingOnMount.current) {
      return;
    }
    // The pending header and streamed message mount separately. Start both at the same pose.
    const time = avatar.ownerDocument.timeline?.currentTime;
    if (typeof time === 'number') {
      avatar.style.setProperty('--assistant-avatar-head-delay', `${-time}ms`);
    }
  }, [avatarRef]);
  const isActive = activity !== 'static';
  // Keep the loaded layers through the return to rest, even on a quick re-entry.
  const [hasBeenActive, setHasBeenActive] = useState(isActive);
  if (isActive && !hasBeenActive) {
    setHasBeenActive(true);
  }
  const allowsMotion = useMediaQuery(
    doNotTranslate('(prefers-reduced-motion: no-preference)'),
  );
  const isSmall = size <= 16;
  const poseImage = useAssistantAvatarPoseImage(
    shape,
    size <= 24,
    allowsMotion && (hasBeenActive || followsPointer),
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
  const faceAssets = isSmall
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
      '--assistant-avatar-eye-depth': String(body.eyeDepth),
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
      data-tracks-pointer={followsPointer || undefined}
      data-activity={activity}
      data-idle-expression={idlePose.expression}
      role={hasAccessibleName ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-hidden={ariaHidden ?? (hasAccessibleName ? undefined : true)}
    >
      <span aria-hidden="true" className={styles.body} />
      <AssistantAvatarLayer
        faceAssets={faceAssets}
        pose={face}
        className={styles.face}
      />
      {hasBeenActive && (
        <AssistantAvatarActivityFace
          faceAssets={faceAssets}
          isSmall={isSmall}
          idleFace={idlePose.expression ?? face}
          eyesClosed={idlePose.eyesClosed}
          isPulsing={allowsMotion && isPulsing}
        />
      )}
    </span>
  );
};
