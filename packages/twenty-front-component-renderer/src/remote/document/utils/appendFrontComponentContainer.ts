export const appendFrontComponentContainer = (): HTMLDivElement => {
  const container = document.createElement('div');

  container.className = 'front-component-container';
  document.body.append(container);

  return container;
};
