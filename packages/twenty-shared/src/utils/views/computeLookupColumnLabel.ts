export const computeLookupColumnLabel = ({
  relationFieldLabel,
  lookupTargetFieldLabel,
}: {
  relationFieldLabel: string;
  lookupTargetFieldLabel: string;
}): string => `${relationFieldLabel} › ${lookupTargetFieldLabel}`;
