import styles from './ChartLegendDot.module.scss';

type ChartLegendDotProps = {
  color: string;
};

export const ChartLegendDot = ({ color }: ChartLegendDotProps) => (
  <div className={styles.dot} style={{ background: color }} />
);
