import { useEffect, useRef } from 'react';

export const useAssistantAvatarPointerTracking = (enabled: boolean) => {
  const avatarRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const avatar = avatarRef.current;
    const view = avatar?.ownerDocument.defaultView;

    if (!enabled || !avatar || !view) {
      return;
    }

    const motion = view.matchMedia('(prefers-reduced-motion: no-preference)');
    let pointer: { x: number; y: number } | undefined;
    let frame: number | undefined;

    const updatePose = () => {
      frame = undefined;
      if (!pointer) {
        return;
      }

      const bounds = avatar.getBoundingClientRect();
      const dx = pointer.x - (bounds.left + bounds.width / 2);
      const dy = pointer.y - (bounds.top + bounds.height / 2);
      // A soft radius keeps nearby motion gentle and caps the turn at the last Blender frame.
      const distance = Math.hypot(dx, dy, bounds.width * 3) || 1;
      avatar.style.setProperty(
        '--assistant-avatar-pointer-turn',
        String((5 * dx) / distance),
      );
      avatar.style.setProperty(
        '--assistant-avatar-pointer-pitch',
        `${(-18 * dy) / distance}deg`,
      );
      avatar.dataset.followingPointer = '';
    };

    const schedulePose = () => {
      if (pointer && frame === undefined) {
        frame = view.requestAnimationFrame(updatePose);
      }
    };

    const resetPose = () => {
      pointer = undefined;
      if (frame !== undefined) {
        view.cancelAnimationFrame(frame);
        frame = undefined;
      }
      delete avatar.dataset.followingPointer;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !motion.matches) {
        resetPose();
        return;
      }
      pointer = { x: event.clientX, y: event.clientY };
      schedulePose();
    };

    const onPointerOut = (event: PointerEvent) => {
      if (!event.relatedTarget) {
        resetPose();
      }
    };

    view.addEventListener('pointermove', onPointerMove, { passive: true });
    view.addEventListener('pointerout', onPointerOut);
    view.addEventListener('blur', resetPose);
    view.addEventListener('resize', schedulePose);
    view.addEventListener('scroll', schedulePose, true);
    motion.addEventListener('change', resetPose);
    return () => {
      view.removeEventListener('pointermove', onPointerMove);
      view.removeEventListener('pointerout', onPointerOut);
      view.removeEventListener('blur', resetPose);
      view.removeEventListener('resize', schedulePose);
      view.removeEventListener('scroll', schedulePose, true);
      motion.removeEventListener('change', resetPose);
      resetPose();
      avatar.style.removeProperty('--assistant-avatar-pointer-turn');
      avatar.style.removeProperty('--assistant-avatar-pointer-pitch');
    };
  }, [enabled]);

  return avatarRef;
};
