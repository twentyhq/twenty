// Only has to outlast a backfill page, since a version that expires reads as a change
export const STORED_FORMULA_FIELD_DIRTY_MARK_VERSION_TTL_MS =
  24 * 60 * 60 * 1000;
