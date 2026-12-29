// All the profile scope can read: who the member is, without the workspace data `currentUser` also leads to
export const PROFILE_QUERY_FIELD_NAMES = new Set([
  'currentUser',
  'id',
  'firstName',
  'lastName',
  'email',
  'locale',
  '__typename',
]);
