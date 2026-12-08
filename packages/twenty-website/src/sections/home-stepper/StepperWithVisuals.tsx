'use client';

import { isDefined } from 'twenty-shared/utils';

import { styled } from '@linaria/react';
import { type ComponentType } from 'react';

import { color, EASING, REDUCED_MOTION } from '@/tokens';

import { type StepperStep } from './data/stepper.data';
import { HomeStepper } from './HomeStepper';

export type StepperVisualStep = StepperStep & {
  Visual: ComponentType<{
    active: boolean;
    progress?: number;
    stepOffset?: number;
  }>;
};

const Slide = styled.div`
  display: flex;
  inset: 0;
  opacity: 0;
  pointer-events: none;
  position: absolute;
  transform: translateY(18px) scale(0.985);
  transition:
    opacity 0.55s ${EASING.gentle},
    transform 0.55s ${EASING.standard};

  &[data-active] {
    opacity: 1;
    pointer-events: auto;
    transform: none;
  }

  ${REDUCED_MOTION} {
    transition: none;
  }
`;

const LightBackdrop = styled.div`
  & [data-illustration='stepper-backdrop'] {
    background-color: ${color('white-hover')};
  }

  & [data-illustration='stepper-backdrop'] canvas {
    filter: invert(1);
    opacity: 0.08;
  }
`;

const stepProgress = (
  stepIndex: number,
  activeStepIndex: number,
  localProgress: number,
) => {
  if (stepIndex < activeStepIndex) {
    return 1;
  }
  if (stepIndex > activeStepIndex) {
    return 0;
  }
  return localProgress;
};

type StepperWithVisualsProps = {
  anchorId?: string;
  steps: readonly StepperVisualStep[];
};

export function StepperWithVisuals({
  anchorId,
  steps,
}: StepperWithVisualsProps) {
  return (
    <LightBackdrop>
      <HomeStepper
        anchorId={anchorId}
        renderVisual={({ activeStepIndex, localProgress }) => {
          let activeVisualIndex = activeStepIndex;
          while (
            activeVisualIndex > 0 &&
            steps[activeVisualIndex - 1].Visual ===
              steps[activeStepIndex].Visual
          ) {
            activeVisualIndex -= 1;
          }

          return steps.map(({ heading, Visual }, stepIndex) => {
            if (Visual === steps[stepIndex - 1]?.Visual) {
              return null;
            }
            const isActive = stepIndex === activeVisualIndex;

            return (
              <Slide data-active={isActive ? '' : undefined} key={heading.id}>
                <Visual
                  active={isActive}
                  stepOffset={Math.max(0, activeStepIndex - stepIndex)}
                  progress={
                    !isDefined(localProgress)
                      ? undefined
                      : stepProgress(
                          stepIndex,
                          activeVisualIndex,
                          localProgress,
                        )
                  }
                />
              </Slide>
            );
          });
        }}
        steps={steps}
      />
    </LightBackdrop>
  );
}
