import { isNonEmptyString } from '@sniptt/guards';

// The input also carries an optional id from the create input, but only the top-level argument routes the mutation
export const resolveViewChildEntityIds = ({
  args,
  params,
}: {
  args:
    | { id?: unknown; input?: { id?: unknown }; inputs?: { id?: unknown }[] }
    | undefined;
  params: { id?: unknown } | undefined;
}): string[] => {
  const routedId = [args?.id, args?.input?.id, params?.id].find(
    isNonEmptyString,
  );
  const bulkIds = Array.isArray(args?.inputs)
    ? args.inputs.map((input) => input?.id)
    : [];

  return [...new Set([routedId, ...bulkIds].filter(isNonEmptyString))];
};
