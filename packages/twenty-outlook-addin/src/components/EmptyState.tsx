import { type ReactNode } from 'react';

type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  description: string;
};

export const EmptyState = ({ icon, title, description }: EmptyStateProps) => (
  <div className="empty-state">
    <span className="empty-state-icon">{icon}</span>
    <h2>{title}</h2>
    <p className="muted">{description}</p>
  </div>
);
