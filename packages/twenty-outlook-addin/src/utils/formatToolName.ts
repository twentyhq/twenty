export const formatToolName = (toolName: string): string => {
  const spacedName = toolName.replaceAll('_', ' ').trim();

  return spacedName.charAt(0).toUpperCase() + spacedName.slice(1);
};
