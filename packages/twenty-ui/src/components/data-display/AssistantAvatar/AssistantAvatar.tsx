import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type CSSProperties } from 'react';

import { themeCssVariables } from '@ui/theme/themeCssVariables';
import { useThemeColorScheme } from '@ui/theme/useThemeColorScheme';

import styles from './AssistantAvatar.module.scss';
import { AssistantAvatarActivityFace } from './internal/components/AssistantAvatarActivityFace';
import { AnimatedAssistantAvatarFace } from './internal/components/AnimatedAssistantAvatarFace';
import { AssistantAvatarLayer } from './internal/components/AssistantAvatarLayer';
import { ASSISTANT_AVATAR_BODY_ASSET_BY_SHAPE } from './internal/constants/assistantAvatarBodyAssetByShape.constant';
import { ASSISTANT_AVATAR_FACE_ASSET_BY_FACE } from './internal/constants/assistantAvatarFaceAssetByFace.constant';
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
  const avatarRef = useAssistantAvatarPointerTracking(followsPointer);
  const mergedRef = useMergedRefs(avatarRef, ref);
  const isDark = useThemeColorScheme() === 'dark';
  const hasAccessibleName =
    isNonEmptyString(ariaLabel) || isNonEmptyString(ariaLabelledBy);
  const isBrightPalette = color === 'sky' || color === 'yellow';
  const faceShade = isBrightPalette ? 11 : 10;
  const body = ASSISTANT_AVATAR_BODY_ASSET_BY_SHAPE[shape];
  const avatarStyle: CSSProperties &
    Record<`--assistant-avatar-${string}`, string> = {
    '--assistant-avatar-body-color':
      themeCssVariables.color[`${color}${isDark ? 5 : 4}`],
    '--assistant-avatar-shade-color':
      themeCssVariables.color[`${color}${isDark ? 3 : 8}`],
    '--assistant-avatar-body-image': `url("${body.front}")`,
    ...((followsPointer || (activity && activity !== 'static')) && {
      '--assistant-avatar-turn-image': `url("${body.turn}")`,
      '--assistant-avatar-eye-depth': body.eyeDepth,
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
      className={clsx(styles.root, className)}
      style={avatarStyle}
      data-shape={shape}
      data-color={color}
      data-face={face}
      data-size={size}
      data-activity={activity}
      data-animated={activity ? activity !== 'static' : isAnimated}
      role={hasAccessibleName ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-hidden={ariaHidden ?? (hasAccessibleName ? undefined : true)}
    >
      <span aria-hidden="true" className={styles.body} />
      <AssistantAvatarLayer
        image={ASSISTANT_AVATAR_FACE_ASSET_BY_FACE[face]}
        className={styles.face}
      />
      {activity && activity !== 'static' && (
        <AssistantAvatarActivityFace key={activity} activity={activity} />
      )}
      {!activity && isAnimated && (
        <AnimatedAssistantAvatarFace key={face} face={face} />
      )}
    </span>
  );
};
