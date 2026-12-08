import { msg } from '@lingui/core/macro';

import { ApplyStepVisual } from './integrator-step-visuals/ApplyStepVisual';

import { type ProgramStepperStep } from './program-stepper-step';

export const INTEGRATOR_STEPPER_STEPS: readonly ProgramStepperStep[] = [
  {
    heading: msg`Apply to *the program*`,
    body: msg`Tell us about your company, your clients and what you've built with Twenty.`,
    Visual: ApplyStepVisual,
  },
  {
    heading: msg`Get your *partner code*`,
    body: msg`We review every application by hand, then send you your code.`,
    Visual: ApplyStepVisual,
  },
  {
    heading: msg`Bring *your clients*`,
    body: msg`Earn 20% of seat revenue for 12 months on every Organization or Enterprise client.`,
    Visual: ApplyStepVisual,
  },
];
