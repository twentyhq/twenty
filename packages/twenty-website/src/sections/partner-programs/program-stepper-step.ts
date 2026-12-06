import { type MessageDescriptor } from '@lingui/core';
import { type ComponentType } from 'react';

// A step of a program's "How it works", in the shape the home stepper takes
// with a page's own visuals (sections/home-stepper, StepperVisualStep).
export type ProgramStepperStep = {
  body: MessageDescriptor;
  heading: MessageDescriptor;
  Visual: ComponentType<{ active: boolean; progress?: number }>;
};
