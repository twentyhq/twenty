export const formatToolReference = ({
  toolName,
  label,
}: {
  toolName: string;
  label: string;
}): string => `[[tool:${toolName}:${label}]]`;
