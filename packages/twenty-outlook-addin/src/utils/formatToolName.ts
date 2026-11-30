export const formatToolName = (toolName: string): string => {
  const words = toolName.replaceAll('_', ' ').trim();

  return words.charAt(0).toUpperCase() + words.slice(1);
};
