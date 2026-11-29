import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Code2, ArrowRight, Laptop, CheckCircle2 } from 'lucide-react';
import ClientWorkGallery from '../components/ClientWorkGallery';
import ClientReviewsSection from '../components/ClientReviewsSection';
import styles from './OurWork.module.css';

export default function OurWork() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className={styles.workPage}>
      {/* ================= 1. PAGE HERO HEADER ================= */}
      <section className={styles.heroSection}>
        <div className="container">
          <div className={styles.heroContent}>
            <div className={styles.badgePill}>
              <Laptop size={14} className={styles.badgeIcon} />
              <span>Client Deliveries &amp; Case Studies</span>
            </div>

            <h1 className={styles.heroTitle}>
              Our <span className={styles.accentText}>Work</span>
            </h1>

            <p className={styles.heroSubtitle}>
              Explore custom software, interactive client dashboards, and production web platforms built and delivered by Ayukam Digital. All software snapshots and demo media are hosted securely in the cloud and synced in real time.
            </p>

            <div className={styles.featurePillsRow}>
              <div className={styles.miniPill}>
                <CheckCircle2 size={13} className={styles.checkIcon} />
                <span>Custom Software Architecture</span>
              </div>
              <div className={styles.miniPill}>
                <CheckCircle2 size={13} className={styles.checkIcon} />
                <span>Cloud-Hosted Media</span>
              </div>
              <div className={styles.miniPill}>
                <CheckCircle2 size={13} className={styles.checkIcon} />
                <span>Verified Client Reviews</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. CLIENT WORK & SOFTWARE SHOWCASE ================= */}
      <div className={styles.galleryWrapper}>
        <ClientWorkGallery
          title="Client Software &amp; Visual Projects"
          subtitle="Explore screenshots, interfaces, and video walkthroughs of software built for our clients."
        />
      </div>

      {/* ================= 3. CLIENT REVIEWS SPACE ================= */}
      <div className={styles.reviewsWrapper}>
        <ClientReviewsSection
          title="Client Reviews &amp; Feedback"
          subtitle="Read verified reviews from businesses we have engineered software for, or leave feedback for your project."
        />
      </div>

      {/* ================= 4. CTA SECTION ================= */}
      <section className={styles.ctaSection}>
        <div className="container">
          <div className={styles.ctaCard}>
            <div className={styles.ctaInner}>
              <h2 className={styles.ctaHeading}>
                Have a software project or web platform in mind?
              </h2>
              <p className={styles.ctaText}>
                We build fast, secure, and modern custom applications tailored to your business operations.
              </p>
              <div className={styles.ctaBtnRow}>
                <Link to="/contact" className={styles.ctaPrimaryBtn}>
                  <span>Get Started with Ayukam →</span>
                </Link>
                <a href="tel:+919503956026" className={styles.ctaPhoneBtn}>
                  <span>Call Us: +91 9503956026</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
