import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type CSSProperties, useState } from 'react';

import { themeCssVariables } from '@ui/theme/themeCssVariables';
import { useThemeColorScheme } from '@ui/theme/useThemeColorScheme';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { useMediaQuery } from '@ui/utilities/responsive/hooks/useMediaQuery';
import { isDefined } from '@ui/utilities/utils/isDefined';

import styles from './AssistantAvatar.module.scss';
import { AssistantAvatarActivityFace } from './internal/components/AssistantAvatarActivityFace';
import { AssistantAvatarHeadDelayEffect } from './internal/components/AssistantAvatarHeadDelayEffect';
import { AssistantAvatarIdleGestureEffect } from './internal/components/AssistantAvatarIdleGestureEffect';
import { AssistantAvatarLayer } from './internal/components/AssistantAvatarLayer';
import { AssistantAvatarPointerTrackingEffect } from './internal/components/AssistantAvatarPointerTrackingEffect';
import { AssistantAvatarPoseSheetEffect } from './internal/components/AssistantAvatarPoseSheetEffect';
import { ASSISTANT_AVATAR_EYE_DEPTH_BY_SHAPE } from './internal/constants/assistantAvatarEyeDepthByShape.constant';
import { ASSISTANT_AVATAR_IDLE_REST_POSE } from './internal/constants/assistantAvatarIdleRestPose.constant';
import { type AssistantAvatarIdlePose } from './internal/types/AssistantAvatarIdlePose';
import { type AssistantAvatarLoadedPoseSheet } from './internal/types/AssistantAvatarLoadedPoseSheet';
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
  const isActive = activity !== 'static' || followsPointer;
  const [hasBeenActive, setHasBeenActive] = useState(isActive);
  if (isActive && !hasBeenActive) {
    setHasBeenActive(true);
  }
  const isPulsing = activity === 'busy';
  const [isPulsingOnMount] = useState(isPulsing);
  const [avatar, setAvatar] = useState<HTMLSpanElement | null>(null);
  const mergedRef = useMergedRefs(hasBeenActive ? setAvatar : null, ref);
  const [idlePose, setIdlePose] = useState<AssistantAvatarIdlePose>(
    ASSISTANT_AVATAR_IDLE_REST_POSE,
  );
  const [loadedPoseSheet, setLoadedPoseSheet] =
    useState<AssistantAvatarLoadedPoseSheet>();
  const isMotionAllowed = useMediaQuery(
    doNotTranslate('(prefers-reduced-motion: no-preference)'),
  );
  const isDark = useThemeColorScheme() === 'dark';

  const isMotionEnabled = isMotionAllowed && hasBeenActive;
  const isIdling = isMotionEnabled && activity === 'idle';
  const isTrackingPointer = isMotionEnabled && followsPointer;
  const isSmall = size <= 16;
  const usesSmallPose = size <= 24;
  const poseSheetPath = `./assets/pose-${shape}${usesSmallPose ? '-small' : ''}.webp`;
  const poseImage =
    isMotionEnabled && loadedPoseSheet?.path === poseSheetPath
      ? loadedPoseSheet.url
      : undefined;
  const activeIdlePose = isIdling ? idlePose : ASSISTANT_AVATAR_IDLE_REST_POSE;

  const hasAccessibleName =
    isNonEmptyString(ariaLabel) || isNonEmptyString(ariaLabelledBy);
  const isBrightPalette = color === 'sky' || color === 'yellow';
  const faceShade = isBrightPalette ? 11 : 10;
  const avatarStyle: CSSProperties &
    Record<`--assistant-avatar-${string}`, string> = {
    '--assistant-avatar-idle-turn': String(activeIdlePose.turn ?? 0),
    '--assistant-avatar-idle-pitch': `${activeIdlePose.pitch ?? 0}deg`,
    '--assistant-avatar-body-color':
      themeCssVariables.color[`${color}${isDark ? 5 : 4}`],
    '--assistant-avatar-shade-color':
      themeCssVariables.color[`${color}${isDark ? 3 : 8}`],
    ...(isDefined(poseImage) && {
      '--assistant-avatar-eye-depth': String(
        ASSISTANT_AVATAR_EYE_DEPTH_BY_SHAPE[shape],
      ),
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
      className={clsx(
        styles.root,
        isDefined(poseImage) && styles.turns,
        className,
      )}
      style={avatarStyle}
      data-shape={shape}
      data-color={color}
      data-face={face}
      data-size={size}
      data-tracks-pointer={followsPointer || undefined}
      data-activity={activity}
      data-idle-expression={activeIdlePose.expression}
      role={hasAccessibleName ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-hidden={ariaHidden ?? (hasAccessibleName ? undefined : true)}
    >
      <span aria-hidden="true" className={styles.body} />
      <AssistantAvatarLayer
        face={face}
        isSmall={isSmall}
        className={styles.face}
      />
      {hasBeenActive && (
        <AssistantAvatarActivityFace
          isSmall={isSmall}
          idleFace={activeIdlePose.expression ?? face}
          isBlinking={activeIdlePose.isBlinking}
          isPulsing={isMotionAllowed && isPulsing}
        />
      )}
      {isMotionEnabled && !isDefined(poseImage) && (
        <AssistantAvatarPoseSheetEffect
          path={poseSheetPath}
          onLoad={setLoadedPoseSheet}
        />
      )}
      {isIdling && (
        <AssistantAvatarIdleGestureEffect
          face={face}
          onPoseChange={setIdlePose}
        />
      )}
      {isTrackingPointer && isDefined(avatar) && (
        <AssistantAvatarPointerTrackingEffect avatar={avatar} />
      )}
      {isPulsingOnMount && isDefined(avatar) && (
        <AssistantAvatarHeadDelayEffect avatar={avatar} />
      )}
    </span>
  );
};
