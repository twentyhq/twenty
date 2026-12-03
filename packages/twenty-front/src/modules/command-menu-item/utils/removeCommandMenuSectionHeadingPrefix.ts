import { isNonEmptyString } from '@sniptt/guards';

export const removeCommandMenuSectionHeadingPrefix = ({
  label,
  sectionHeading,
}: {
  label: string;
  sectionHeading: string;
}) => {
  const prefix = `${sectionHeading} `;

  if (!label.toLowerCase().startsWith(prefix.toLowerCase())) {
    return label;
  }

  const labelWithoutPrefix = label.slice(prefix.length);

  return isNonEmptyString(labelWithoutPrefix.trim())
    ? labelWithoutPrefix
    : label;
};
