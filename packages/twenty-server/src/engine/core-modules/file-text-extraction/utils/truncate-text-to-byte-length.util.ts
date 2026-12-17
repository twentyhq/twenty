// encodeInto stops before a character that does not fit, so the cut never splits one
export const truncateTextToByteLength = ({
  text,
  maxByteLength,
}: {
  text: string;
  maxByteLength: number;
}): string => {
  const { read } = new TextEncoder().encodeInto(
    text,
    new Uint8Array(Math.max(maxByteLength, 0)),
  );

  return text.slice(0, read);
};
