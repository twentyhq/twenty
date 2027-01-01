export const hasQueryParameter = ({
  url,
  name,
  value,
}: {
  url: string;
  name: string;
  value: string;
}): boolean =>
  URL.canParse(url) && new URL(url).searchParams.get(name) === value;
