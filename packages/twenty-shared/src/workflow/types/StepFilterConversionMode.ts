// AS_WORKFLOW_FILTERS_READ converts what STRICT refuses, read the way the workflow filter evaluation reads it
// Frozen: the 2-76 and 2-77 upgrade commands write what this mode converts, so its output must not change
export type StepFilterConversionMode = 'STRICT' | 'AS_WORKFLOW_FILTERS_READ';
