export type CoreObjectCommandConfirmation = {
  title: string;
  subtitle: string;
  confirmButtonText: string;
  onConfirm: () => Promise<unknown>;
};
