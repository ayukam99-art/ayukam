import React from 'react';
import { Lock, Zap, Smartphone, Search } from 'lucide-react';
import styles from './FloatingVisual.module.css';

export default function FloatingVisual() {
  return (
    <div className={styles.heroVisualWrapper}>
      <div className={styles.browserWindow}>
        {/* Top Browser Header */}
        <div className={styles.windowHeader}>
          <div className={styles.trafficDots}>
            <span className={styles.dot} />
            <span className={styles.dot} />
            <span className={styles.dot} />
          </div>

          <div className={styles.urlBar}>
            <Lock size={10} className={styles.lockIcon} />
            <span className={styles.urlText}>ayukam.agency</span>
          </div>

          <div className={styles.badgePill}>Live Preview</div>
        </div>

        {/* Minimal Website Showcase Inside Browser */}
        <div className={styles.browserContent}>
          <div className={styles.previewHero}>
            <span className={styles.previewTag}>Modern Web Development</span>
            <h4 className={styles.previewTitle}>Bespoke Digital Presence</h4>
            <p className={styles.previewSub}>
              Handcrafted for local businesses with sub-second mobile loading speed.
            </p>
          </div>

          <div className={styles.previewCardsRow}>
            <div className={styles.miniCard}>
              <span className={styles.miniBar} />
              <div className={styles.miniContent}>
                <span className={styles.miniTitle}>Zero Bloat</span>
                <span className={styles.miniText}>Clean static architecture</span>
              </div>
            </div>
            <div className={styles.miniCard}>
              <span className={styles.miniBarAccent} />
              <div className={styles.miniContent}>
                <span className={styles.miniTitle}>1-Tap Funnel</span>
                <span className={styles.miniText}>Direct WhatsApp &amp; Calls</span>
              </div>
            </div>
          </div>

          {/* Minimal Performance Footer Strip */}
          <div className={styles.previewFooter}>
            <div className={styles.metricItem}>
              <Zap size={13} className={styles.metricIcon} />
              <span>0.3s Load</span>
            </div>
            <div className={styles.metricDivider} />
            <div className={styles.metricItem}>
              <Smartphone size={13} className={styles.metricIcon} />
              <span>Mobile-First</span>
            </div>
            <div className={styles.metricDivider} />
            <div className={styles.metricItem}>
              <Search size={13} className={styles.metricIcon} />
              <span>Local SEO</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
