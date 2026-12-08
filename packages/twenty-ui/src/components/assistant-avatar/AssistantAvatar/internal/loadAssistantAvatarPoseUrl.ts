const loaders = import.meta.glob<string>('./assets/pose-*.webp', {
  import: 'default',
  query: '?url&no-inline',
});

export const loadAssistantAvatarPoseUrl = async (path: string) =>
  loaders[path]?.();
