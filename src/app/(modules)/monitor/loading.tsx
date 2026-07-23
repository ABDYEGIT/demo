import styles from "./monitor.module.css";
import { MONITOR_THEME as T } from "./theme";
import type { CSSProperties } from "react";

const cssVars = {
  "--m-bg": T.bg,
  "--m-r-card": T.radiusCard,
  "--m-r-main": T.radiusMain,
  "--m-r-pill": T.radiusPill,
  "--m-text1": T.text1,
} as CSSProperties;

/** Veri gelene kadar aynı yüksekliklerde iskelet — yerleşim zıplamaz. */
export default function MonitorLoading() {
  return (
    <div className={styles.root} style={cssVars}>
      <div className={styles.skel} style={{ height: 52, borderRadius: 999 }} />
      <div className={styles.skel} style={{ height: 300, borderRadius: 28 }} />
      <div className={styles.slots}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className={styles.skel} style={{ height: 58, borderRadius: 999 }} />
        ))}
      </div>
      <div className={styles.skel} style={{ height: 47, borderRadius: 999 }} />
      <div className={styles.skel} style={{ height: 51, borderRadius: 999 }} />
    </div>
  );
}
