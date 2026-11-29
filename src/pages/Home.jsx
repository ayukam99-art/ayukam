import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Utensils,
  ShoppingBag,
  Briefcase,
  Layers,
  Users,
  GraduationCap,
  Compass,
  Camera,
  Zap,
  Smartphone,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import ServiceCard from '../components/ServiceCard';
import ClientWorkGallery from '../components/ClientWorkGallery';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import styles from './Home.module.css';

gsap.registerPlugin(ScrollTrigger);

const SERVICES_DATA = [
  {
    id: 'hospitality',
    targetType: 'Food & Hospitality (Cafes, Restaurants, Hotels, Bakeries)',
    icon: Utensils,
    title: 'Food & Hospitality',
    subcategories: ['Cafes', 'Restaurants', 'Hotels', 'Bakeries'],
    description: 'Interactive mobile menus, direct table reservations via WhatsApp, and Google Maps local SEO geo-routing.',
  },
  {
    id: 'retail',
    targetType: 'Retail & E-commerce (Clothing, Cosmetics, Grocery, Jewellery)',
    icon: ShoppingBag,
    title: 'Retail & E-commerce',
    subcategories: ['Clothing', 'Cosmetics', 'Grocery', 'Jewellery'],
    description: 'Fast, lightweight product showcases with instant WhatsApp inquiry buttons and seamless local ordering.',
  },
  {
    id: 'services',
    targetType: 'Professional & Local Services (Salons, Repair, Cleaning, Consulting)',
    icon: Briefcase,
    title: 'Professional Services',
    subcategories: ['Salons', 'Repair', 'Cleaning', 'Consulting'],
    description: 'Clear service listings, verified client reviews, and 1-tap call funnels to capture local customer appointments.',
  },
  {
    id: 'students',
    targetType: 'Students & Fresh Graduates (Portfolios, Resumes, Capstones, Academics)',
    icon: GraduationCap,
    title: 'Students & Portfolios',
    subcategories: ['Personal Portfolios', 'Interactive CVs', 'Academic Projects'],
    description: 'Sub-second loading digital resumes, GitHub project showcases, and custom domains built for recruiters.',
  },
  {
    id: 'interiors',
    targetType: 'Interior Designers & Modular Kitchens (Modular Kitchens, Living Spaces, 3D Walkthroughs, Renovation)',
    icon: Compass,
    title: 'Interior Designers',
    subcategories: ['Modular Kitchens', 'Residential Spaces', '3D Walkthroughs'],
    description: 'High-definition visual lookbooks, material cost inquiries, and direct WhatsApp site visit scheduling.',
  },
  {
    id: 'photography',
    targetType: 'Wedding Photographers & Studios (Weddings, Pre-Wedding Films, Destination, Portraiture)',
    icon: Camera,
    title: 'Wedding & Photography',
    subcategories: ['Wedding Films', 'Pre-Wedding', 'Client Proofing'],
    description: 'Edge-to-edge photo galleries, cinematic video trailer embeds, and instant date booking availability checkers.',
  }
];

export default function Home() {
  const location = useLocation();

  useEffect(() => {
    let targetId = null;
    if (location.pathname === '/about') {
      targetId = 'about-us';
    } else if (location.pathname === '/services') {
      targetId = 'services';
    } else if (location.hash) {
      targetId = location.hash.replace('#', '');
    }

    if (targetId) {
      const el = document.getElementById(targetId);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    }
  }, [location.pathname, location.hash]);

  // Clean GSAP animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.gsap-hero-item', {
        y: 20,
        opacity: 0,
        stagger: 0.1,
        duration: 0.65,
        ease: 'power2.out',
      });

      gsap.from('.gsap-service-card', {
        scrollTrigger: {
          trigger: '#services',
          start: 'top 82%',
          toggleActions: 'play none none reverse',
        },
        y: 25,
        opacity: 0,
        stagger: 0.08,
        duration: 0.6,
        ease: 'power2.out',
      });

      gsap.from('.gsap-about-reveal', {
        scrollTrigger: {
          trigger: '#about-us',
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
        y: 20,
        opacity: 0,
        stagger: 0.1,
        duration: 0.6,
        ease: 'power2.out',
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className={styles.homeWrapper}>
      {/* ================= 1. HERO SECTION ================= */}
      <section id="home" className={styles.heroSection}>
        <div className={`container ${styles.heroContainer}`}>
          {/* Left Column: Clear, Punchy Copy */}
          <div className={styles.heroCopy}>
            <div className={`${styles.pillBadge} gsap-hero-item`}>
              <span className={styles.pillPulse} />
              <span className={styles.pillText}>Ayukam • Custom Web Development</span>
            </div>

            <h1 className={`${styles.heroHeadline} gsap-hero-item`}>
              Fast, Modern Websites Built for <span className={styles.accentText}>Local Businesses.</span>
            </h1>

            <p className={`${styles.heroSubheadline} gsap-hero-item`}>
              We craft lightweight, high-performance websites designed to convert visitors into customers. Mobile-first, fast-loading, and zero bloat.
            </p>

            <div className={`${styles.heroActions} gsap-hero-item`}>
              <Link to="/contact" className={styles.primaryCta} id="hero-get-website-cta">
                <span>Get a Website →</span>
              </Link>

              <a href="#services" className={styles.secondaryCta} id="hero-services-btn">
                <span>Explore Services</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. SERVICES SECTION ================= */}
      <section id="services" className={styles.solutionsSection}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTag}>
              <Layers size={14} />
              <span>Services</span>
            </div>
            <h2 className={styles.sectionTitle}>
              Websites Tailored to Your Business
            </h2>
            <p className={styles.sectionDesc}>
              Every Ayukam website is custom-crafted around the exact booking, menu, or inquiry flow your business needs.
            </p>
          </div>

          {/* Clean 3x2 Grid */}
          <div className={styles.cardsGrid}>
            {SERVICES_DATA.map((service) => (
              <div key={service.id} className="gsap-service-card">
                <ServiceCard {...service} />
              </div>
            ))}
          </div>

          <div className={styles.servicesFooterCta}>
            <span>Looking for a tailored solution for your store or studio?</span>
            <Link to="/contact" className={styles.inlineCtaLink} id="services-footer-get-website-cta">
              <span>Get in Touch →</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ================= 3. ABOUT US SECTION ================= */}
      <section id="about-us" className={styles.aboutSection}>
        <div className="container">
          <div className={styles.aboutGrid}>
            {/* Left Story Column */}
            <div className={`${styles.aboutStoryCol} gsap-about-reveal`}>
              <div className={styles.sectionTag}>
                <Users size={14} />
                <span>About Ayukam</span>
              </div>
              <h2 className={styles.aboutHeading}>
                Built for speed. Designed for results.
              </h2>
              <p className={styles.aboutLeadText}>
                Small businesses shouldn't have to settle for bloated, slow-loading templates that frustrate mobile visitors.
              </p>
              <p className={styles.aboutBodyText}>
                We handcraft bespoke, mobile-first websites from scratch. No unnecessary plugins, no sluggish database queries—just clean, modern design that turns local searches into real customers.
              </p>

              <div className={styles.aboutCtaBox}>
                <Link to="/contact" className={styles.primaryCta}>
                  <span>Get a Website →</span>
                </Link>
                <Link to="/our-work#client-reviews" className={styles.secondaryCta}>
                  <span>Read Client Reviews ★</span>
                </Link>
              </div>
            </div>

            {/* Right Benefits Column */}
            <div className={`${styles.aboutFeaturesCol} gsap-about-reveal`}>
              <div className={styles.featureCard}>
                <div className={styles.featureIconBox}>
                  <Zap size={20} />
                </div>
                <div>
                  <h3 className={styles.featureTitle}>Instant Loading</h3>
                  <p className={styles.featureDesc}>
                    Lightweight static architecture engineered for sub-second cellular loading speed.
                  </p>
                </div>
              </div>

              <div className={styles.featureCard}>
                <div className={styles.featureIconBox}>
                  <Smartphone size={20} />
                </div>
                <div>
                  <h3 className={styles.featureTitle}>Mobile-First Touch</h3>
                  <p className={styles.featureDesc}>
                    Thoughtfully designed for thumb ergonomics, WhatsApp chats, and 1-tap phone calls.
                  </p>
                </div>
              </div>

              <div className={styles.featureCard}>
                <div className={styles.featureIconBox}>
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className={styles.featureTitle}>Zero Maintenance Panic</h3>
                  <p className={styles.featureDesc}>
                    Hosted on modern cloud infrastructure with zero plugin vulnerabilities and 99.9% uptime.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 3.5 CLIENT WORK & SOFTWARE SHOWCASE ================= */}
      <div id="work">
        <ClientWorkGallery
          title="Our Work &amp; Client Software"
          subtitle="Software applications and digital platforms engineered by Ayukam Digital."
        />
      </div>

      {/* ================= 4. CTA BANNER ================= */}
      <section id="contact" className={styles.ctaBannerSection}>
        <div className="container">
          <div className={styles.ctaBanner}>
            <div className={styles.ctaContent}>
              <h2 className={styles.ctaHeadline}>
                Ready to elevate your business with a modern website?
              </h2>
              <p className={styles.ctaSub}>
                Get a comprehensive website consultation and custom proposal within 24 hours.
              </p>

              <div className={styles.ctaBtnRow}>
                <Link to="/contact" className={styles.ctaBigBtn} id="banner-get-website-cta">
                  <span>Get a Website →</span>
                </Link>

                <div className={styles.ctaPhoneDirect}>
                  <span>Direct Hotline:</span>
                  <div className={styles.ctaHotlineLinks}>
                    <a href="tel:+919503956026">+91 9503956026</a>
                    <span className={styles.ctaHotlineSlash}>/</span>
                    <a href="tel:+919226115976">+91 9226115976</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
