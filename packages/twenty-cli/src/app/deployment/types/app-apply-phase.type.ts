export type AppApplyPhase =
  | 'build'
  | 'preview'
  | 'confirmation'
  | 'registration'
  | 'installation'
  | 'upload'
  | 'start'
  | 'applicationInstalls'
  | 'sync'
  | 'applicationUninstalls'
  | 'deferredOperations'
  | 'pullBase'
  | 'clientGeneration';

export type AppApplyOutcome = 'not-started' | 'partial' | 'unknown' | 'applied';
