import { msg } from '@lingui/core/macro';

import { CreatorWalkthrough } from './creator-step-visuals/CreatorWalkthrough';

import { type ProgramStepperStep } from './program-stepper-step';

// The home stepper's form: a heading with its accent, one line under it.
export const CREATOR_STEPPER_STEPS: readonly ProgramStepperStep[] = [
  {
    heading: msg`Apply to *the program*`,
    body: msg`We review every application within 5 business days, then send your link.`,
    Visual: CreatorWalkthrough,
  },
  {
    heading: msg`Share *your link*`,
    body: msg`Every signup within 30 days of a click on it is yours.`,
    Visual: CreatorWalkthrough,
  },
  {
    heading: msg`Earn 20% *for 12 months*`,
    body: msg`On seat revenue from Cloud Organization and Enterprise plans, per customer.`,
    Visual: CreatorWalkthrough,
  },
];
