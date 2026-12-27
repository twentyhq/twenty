const PLAIN_SEGMENT_PATTERN = /^[^\s.[\]]+/;
const LITERAL_SEGMENT_PATTERN = /^\[([^\]]*)\]/;
const NEVER_RESOLVED_LAST_SEGMENT_PATTERN =
  /^(-?\d+(\.\d+)?|true|false|null|undefined)$/;

// The keys a variable reads, as evalFromContext splits them; undefined for a path it reads another way than key by key
export const parseStepFilterVariablePath = (
  variablePath: string,
): string[] | undefined => {
  const segments: string[] = [];
  let remainingPath = variablePath;
  let isLastSegmentLiteral = false;

  while (remainingPath.length > 0) {
    const literalSegment = LITERAL_SEGMENT_PATTERN.exec(remainingPath);
    const segment = literalSegment ?? PLAIN_SEGMENT_PATTERN.exec(remainingPath);

    if (segment === null) {
      return undefined;
    }

    segments.push(literalSegment?.[1] ?? segment[0]);
    isLastSegmentLiteral = literalSegment !== null;
    remainingPath = remainingPath.slice(segment[0].length);

    if (remainingPath.length === 0) {
      break;
    }

    if (!remainingPath.startsWith('.') || remainingPath.length === 1) {
      return undefined;
    }

    remainingPath = remainingPath.slice(1);
  }

  const lastSegment = segments[segments.length - 1];

  return lastSegment === undefined ||
    (!isLastSegmentLiteral &&
      NEVER_RESOLVED_LAST_SEGMENT_PATTERN.test(lastSegment))
    ? undefined
    : segments;
};
