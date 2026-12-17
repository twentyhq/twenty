export type UnipileInitialSync = {
  status: 'pending' | 'running' | 'failed' | 'completed';
  started_at?: string;
};
