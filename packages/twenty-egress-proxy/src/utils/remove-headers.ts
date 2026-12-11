// Takes and returns headers in rawHeaders form, so casing and repeated headers survive.
export const removeHeaders = ({
  rawHeaders,
  names,
}: {
  rawHeaders: string[];
  names: ReadonlySet<string>;
}): string[] =>
  rawHeaders.flatMap((value, index) =>
    index % 2 === 0 && !names.has(value.toLowerCase())
      ? [value, rawHeaders[index + 1]]
      : [],
  );
