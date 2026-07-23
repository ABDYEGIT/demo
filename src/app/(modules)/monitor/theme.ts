/**
 * Hat Monitörü tasarım token'ları — tek kaynak.
 * CSS tarafı bu değerleri CSS değişkeni olarak alır (MonitorClient kök stilinde).
 */
export const MONITOR_THEME = {
  bg: "radial-gradient(120% 90% at 50% 8%, #1E1F23 0%, #0B0B0C 62%)",
  card: "linear-gradient(180deg, rgba(255,255,255,.075), rgba(255,255,255,.025))",
  cardHover: "linear-gradient(180deg, rgba(255,255,255,.105), rgba(255,255,255,.04))",
  border: "rgba(255,255,255,.08)",
  borderHover: "rgba(255,255,255,.16)",
  text1: "#F3F3F4",
  text2: "#9698A0",
  alarm: "#C4675E", // tek renk istisnası: duruş/alarm
  barFill: "linear-gradient(90deg,#61636A,#EDEEF0)",
  barTrack: "linear-gradient(180deg,#26272B,#17181A)",
  ringFrom: "#61636A",
  ringTo: "#EDEEF0",
  radiusCard: "24px",
  radiusMain: "28px",
  radiusPill: "999px",
  ease: "cubic-bezier(.2,.8,.2,1)",
} as const;

/** Eleman tipine göre hover perdeleri (Hz) */
export const SOUND_FREQ = {
  metric: 880,
  station: 660,
  target: 520,
  alarm: 320,
} as const;

/** Hedef OEE — halkanın altındaki referans değer */
export const OEE_TARGET = 85.0;
