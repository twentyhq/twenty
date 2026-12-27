// AS_WORKFLOW_FILTERS_READ converts what STRICT refuses the way the workflow filter evaluation reads it: a filter on a plain text, a field the object lacks or a path inside a field read from the event, a value that is not a text read as its text
export type StepFilterConversionMode = 'STRICT' | 'AS_WORKFLOW_FILTERS_READ';
