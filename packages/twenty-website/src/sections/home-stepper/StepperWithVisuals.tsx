'use client';

import { styled } from '@linaria/react';
import { type ComponentType } from 'react';

import { color } from '@/tokens';

import { type StepperStep } from './data/stepper.data';
import { HomeStepper } from './HomeStepper';

const LightBackdrop = styled.div`
  & [data-illustration='stepper-backdrop'] {
    background-color: ${color('white-hover')};
  }

  & [data-illustration='stepper-backdrop'] canvas {
    filter: invert(1);
    opacity: 0.08;
  }
`;

type StepperWithVisualsProps = {
  anchorId?: string;
  steps: readonly StepperStep[];
  Visual: ComponentType<{ progress?: number; stepOffset: number }>;
};

export function StepperWithVisuals({
  anchorId,
  steps,
  Visual,
}: StepperWithVisualsProps) {
  return (
    <LightBackdrop>
      <HomeStepper
        anchorId={anchorId}
        renderVisual={({ activeStepIndex, localProgress }) => (
          <Visual progress={localProgress} stepOffset={activeStepIndex} />
        )}
        steps={steps}
      />
    </LightBackdrop>
  );
}
