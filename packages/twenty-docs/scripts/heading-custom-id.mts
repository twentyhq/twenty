export const CUSTOM_ID_PATTERN = /[ \t]*\{#([^}]*)\}[ \t]*$/;

const HEADING_CUSTOM_ID_PATTERN = new RegExp(
  `^([ \\t]{0,3}#{1,6}[ \\t].*?)${CUSTOM_ID_PATTERN.source}`,
  'gm',
);

// Mintlify strips `## Title {#id}` heading ids before parsing; MDX would read `{#id}` as an expression.
export const removeHeadingCustomIds = (content: string) =>
  content.replace(HEADING_CUSTOM_ID_PATTERN, '$1');
