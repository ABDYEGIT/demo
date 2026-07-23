"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { useHoverSound } from "@/lib/useHoverSound";
import { MONITOR_THEME as T, OEE_TARGET, SOUND_FREQ } from "./theme";
import type { MonitorData } from "./data";
import styles from "./monitor.module.css";

const nf = new Intl.NumberFormat("tr-TR");
const nf1 = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** theme.ts token'larını CSS değişkenlerine çevirir — tek kaynak. */
const cssVars: CSSProperties = {
  "--m-bg": T.bg,
  "--m-card": T.card,
  "--m-card-hover": T.cardHover,
  "--m-border": T.border,
  "--m-border-hover": T.borderHover,
  "--m-text1": T.text1,
  "--m-text2": T.text2,
  "--m-alarm": T.alarm,
  "--m-bar-fill": T.barFill,
  "--m-bar-track": T.barTrack,
  "--m-r-card": T.radiusCard,
  "--m-r-main": T.radiusMain,
  "--m-r-pill": T.radiusPill,
  "--m-ease": T.ease,
} as CSSProperties;

function useClock() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const fmt = () =>
      setTime(new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(new Date()));
    fmt();
    const t = setInterval(fmt, 30000);
    return () => clearInterval(t);
  }, []);
  return time;
}

/** 196px ana etkinlik halkası (progres + 26sn'de dönen kesikli dekoratif halka) */
function OeeRing({ value }: { value: number }) {
  const R = 84;
  const C = 2 * Math.PI * R;
  const off = C * (1 - Math.min(100, Math.max(0, value)) / 100);
  return (
    <div
      className={styles.ringWrap}
      role="img"
      aria-label={`Hat etkinliği yüzde ${nf1.format(value)}, hedef yüzde ${nf1.format(OEE_TARGET)}`}
    >
      {/* dekoratif kesikli halka */}
      <svg className={styles.dashRing} viewBox="0 0 224 224" aria-hidden>
        <circle
          cx="112"
          cy="112"
          r="104"
          fill="none"
          stroke={T.text2}
          strokeOpacity="0.3"
          strokeWidth="1.5"
          strokeDasharray="2 11"
        />
      </svg>
      <svg width="196" height="196" viewBox="0 0 196 196" aria-hidden>
        <defs>
          <linearGradient id="oeeRingGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={T.ringFrom} />
            <stop offset="100%" stopColor={T.ringTo} />
          </linearGradient>
        </defs>
        <circle cx="98" cy="98" r={R} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="11" />
        <circle
          cx="98"
          cy="98"
          r={R}
          fill="none"
          stroke="url(#oeeRingGrad)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={off}
          transform="rotate(-90 98 98)"
        />
      </svg>
      <div className={styles.ringCenter}>
        <div className={styles.ringValue}>{nf1.format(value)}</div>
        <div className={styles.ringSub}>etkinlik · hedef {nf1.format(OEE_TARGET)}</div>
      </div>
    </div>
  );
}

/** 30px istasyon doluluk halkası */
function SlotRing({ pct, alarm, dim }: { pct: number | null; alarm?: boolean; dim?: boolean }) {
  const R = 12;
  const C = 2 * Math.PI * R;
  const val = pct ?? (alarm ? 22 : 0);
  const stroke = alarm ? T.alarm : dim ? T.text2 : T.text1;
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" role="img" aria-label={pct !== null ? `Doluluk yüzde ${pct}` : alarm ? "Durdu" : "Bekliyor"}>
      <circle cx="15" cy="15" r={R} fill="none" stroke="rgba(255,255,255,.10)" strokeWidth="3.5" />
      <circle
        cx="15"
        cy="15"
        r={R}
        fill="none"
        stroke={stroke}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - val / 100)}
        transform="rotate(-90 15 15)"
      />
    </svg>
  );
}

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div>
      <div className={styles.label}>{label}</div>
      <div className={styles.metricValue}>
        {value}
        {unit && <span className={styles.metricUnit}> {unit}</span>}
      </div>
    </div>
  );
}

export function MonitorClient({ data }: { data: MonitorData }) {
  const { enabled, ready, toggle, bind } = useHoverSound();
  const clock = useClock();
  const calisiyor = data.alarm === null;
  const hedefOran = data.hedef && data.hedef.hedef > 0 ? Math.min(1, data.hedef.uretilen / data.hedef.hedef) : 0;

  return (
    <div className={styles.root} style={cssVars}>
      {/* 1 · üst şerit */}
      <div className={styles.topbar}>
        <Link
          href={`/monitor?hat=${encodeURIComponent(data.digerHat)}`}
          className={styles.lineBadge}
          title={`${data.digerHat} hattına geç`}
          aria-label={`Şu an ${data.hat} hattı görüntüleniyor. ${data.digerHat} hattına geç`}
        >
          {data.hat.slice(0, 1)}
        </Link>
        <div>
          <div className={styles.lineName}>{data.hat} Hattı</div>
          <div className={styles.label}>
            {data.makineSayisi} istasyon · {data.vardiya} vardiyası · {data.gun} verisi
          </div>
        </div>
        <div className={styles.statusPill} {...bind(SOUND_FREQ.metric)}>
          <span className={styles.breathDot} style={calisiyor ? undefined : { background: T.alarm }} aria-hidden />
          {clock ?? "--:--"} · {calisiyor ? "çalışıyor" : "duruş var"}
        </div>
        <button
          type="button"
          className={styles.soundBtn}
          onClick={toggle}
          aria-pressed={enabled}
          aria-label={enabled ? "Hover seslerini kapat" : "Hover seslerini aç"}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M4 9v6h4l5 4V5L8 9H4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            {enabled ? (
              <path d="M16.5 8.5a5 5 0 0 1 0 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            ) : (
              <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            )}
          </svg>
          {ready ? (enabled ? "ses açık" : "ses kapalı") : "ses"}
        </button>
      </div>

      {/* 2 · ana kart */}
      <div className={styles.mainCard} {...bind(SOUND_FREQ.metric)}>
        <div className={styles.metricCol}>
          <Metric
            label="Çevrim süresi"
            value={data.cevrimSn === null ? "—" : nf1.format(data.cevrimSn)}
            unit="sn"
          />
          <Metric label="Kalıp sıcaklığı" value={nf.format(Math.round(data.kalipSicaklik))} unit="°C" />
        </div>
        <OeeRing value={data.oee} />
        <div className={styles.metricColRight}>
          <Metric label="Fire oranı" value={nf1.format(data.fireOrani)} unit="%" />
          <Metric label="Üretim adedi" value={nf.format(data.uretimAdedi)} />
        </div>
      </div>

      {/* 3 · istasyon slotları */}
      <div className={styles.slots}>
        {data.istasyonlar.map((s) => {
          const alarm = s.durum === "durdu";
          const planned = s.durum === "planli";
          const waiting = s.durum === "bekliyor";
          return (
            <div
              key={s.kod}
              className={[
                styles.slot,
                alarm ? styles.slotAlarm : "",
                planned ? styles.slotPlanned : "",
                waiting ? styles.slotWaiting : "",
              ].join(" ")}
              title={`${s.kod} · ${s.ad}`}
              {...bind(SOUND_FREQ.station)}
            >
              <SlotRing pct={s.yuzde} alarm={alarm} dim={planned || waiting} />
              <span className={styles.slotName}>{s.kod}</span>
              <span className={styles.slotValue}>
                {alarm ? "durdu" : planned ? "planlı duruş" : waiting ? "bekliyor" : `%${s.yuzde}`}
              </span>
            </div>
          );
        })}
      </div>

      {/* 4 · vardiya hedefi */}
      {data.hedef && (
        <div className={styles.targetStrip} {...bind(SOUND_FREQ.target)}>
          <span className={styles.label}>Vardiya hedefi</span>
          <div
            className={styles.track}
            role="img"
            aria-label={`Vardiya hedefi: ${nf.format(data.hedef.uretilen)} / ${nf.format(data.hedef.hedef)}`}
          >
            <div className={styles.trackFill} style={{ width: `${hedefOran * 100}%` }} />
          </div>
          <span className={styles.targetValue}>
            {nf.format(data.hedef.uretilen)} <span className={styles.muted}>/ {nf.format(data.hedef.hedef)}</span>
          </span>
        </div>
      )}

      {/* 5 · alarm */}
      <div aria-live="polite">
        {data.alarm && (
          <div className={styles.alarmStrip} {...bind(SOUND_FREQ.alarm, { detune: -14, lowpass: 1400 })}>
            <span className={styles.pulseDot} aria-hidden />
            <span className={styles.alarmText}>
              {data.alarm.metin}
              {data.alarm.not ? <span className={styles.muted}> · {data.alarm.not}</span> : null}
            </span>
            <span className={styles.durationPill}>
              {data.alarm.sureDk >= 120
                ? `${Math.floor(data.alarm.sureDk / 60)} sa ${data.alarm.sureDk % 60} dk`
                : `${data.alarm.sureDk} dk`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
