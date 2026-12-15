// Text is sorted by this locale's Unicode collation wherever records are ordered: Postgres orders and pages
// with its ICU collation (`en-x-icu`) and the frontend cache with Intl.Collator, so neither depends on the
// database default collation. `en` has no tailoring, so it orders like the Unicode root collation
export const TEXT_SORT_LOCALE = 'en';
