const circleUrls = import.meta.glob<string>('./assets/pose-circle*.webp', {
  import: 'default',
  query: '?url&no-inline',
  eager: true,
});

const loaders = import.meta.glob<string>(
  ['./assets/pose-*.webp', '!./assets/pose-circle*.webp'],
  { import: 'default', query: '?url' },
);

export const loadAssistantAvatarPoseUrl = async (path: string) =>
  circleUrls[path] ?? loaders[path]?.();
