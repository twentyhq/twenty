// PROPOSE: a person approves each call. REFUSE: one should, but this run cannot ask them.
// ALLOW: nobody reviews the run, so its access to the application is enough
export type DestructiveCallPolicy = 'PROPOSE' | 'REFUSE' | 'ALLOW';
