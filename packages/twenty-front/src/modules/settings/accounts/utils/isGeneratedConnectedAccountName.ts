export const isGeneratedConnectedAccountName = ({
  name,
  connectionProviderDisplayName,
}: {
  name: string;
  connectionProviderDisplayName: string;
}): boolean => {
  const generatedNamePrefix = `${connectionProviderDisplayName} #`;

  return (
    name.startsWith(generatedNamePrefix) &&
    /^\d+$/.test(name.slice(generatedNamePrefix.length))
  );
};
