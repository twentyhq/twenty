import { useReducedMotion } from 'framer-motion';
import { useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

type UseHintWidthAnimationArgs = {
  durationInMs: number;
  easing: string;
};

export const useHintWidthAnimation = ({
  durationInMs,
  easing,
}: UseHintWidthAnimationArgs) => {
  const prefersReducedMotion = useReducedMotion();
  const [isHintSettled, setIsHintSettled] = useState(true);
  const hintTrackRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);

  const animateHintWidth = (isCollapsing: boolean) => {
    const hintTrack = hintTrackRef.current;
    const hintElement = hintRef.current;

    if (
      prefersReducedMotion ||
      !isDefined(hintTrack) ||
      !isDefined(hintElement)
    ) {
      return;
    }

    setIsHintSettled(false);
    hintTrack.getAnimations().forEach((animation) => animation.cancel());

    const hintAnimation = hintTrack.animate(
      [
        { width: `${hintTrack.getBoundingClientRect().width}px` },
        { width: `${isCollapsing ? 0 : hintElement.scrollWidth}px` },
      ],
      { duration: durationInMs, easing },
    );

    hintAnimation.finished
      .then(() => setIsHintSettled(true))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          throw error;
        }
      });
  };

  return { hintTrackRef, hintRef, isHintSettled, animateHintWidth };
};
