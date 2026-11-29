import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Utensils,
  ShoppingBag,
  Briefcase,
  GraduationCap,
  Compass,
  Camera,
  Layers,
  ArrowRight
} from 'lucide-react';
import ServiceCard from '../components/ServiceCard';
import styles from './Services.module.css';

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

export default function Services() {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const [selectedFilter, setSelectedFilter] = useState(initialCategory);
  const containerRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);

    const ctx = gsap.context(() => {
      gsap.from(`.${styles.pageHeader} > *`, {
        y: 20,
        opacity: 0,
        stagger: 0.1,
        duration: 0.65,
        ease: 'power2.out',
      });

      gsap.from('.gsap-service-card-item', {
        scrollTrigger: {
          trigger: `.${styles.servicesGrid}`,
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
        y: 20,
        opacity: 0,
        stagger: 0.08,
        duration: 0.6,
        ease: 'power2.out',
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    gsap.fromTo(
      '.gsap-service-card-item',
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: 'power2.out' }
    );
  }, [selectedFilter]);

  const filteredServices = selectedFilter === 'all'
    ? SERVICES_DATA
    : SERVICES_DATA.filter((s) => s.id === selectedFilter);

  return (
    <div className={styles.servicesPageWrapper} ref={containerRef}>
      <div className={styles.container}>
        {/* Page Header */}
        <header className={styles.pageHeader}>
          <div className={styles.pillBadge}>
            <Layers size={14} />
            <span>Web Solutions</span>
          </div>

          <h1 className={styles.title}>
            Website Development <span className={styles.amberText}>Services</span>
          </h1>

          <p className={styles.description}>
            Tailored digital platforms crafted for small businesses, local trades, and creators.
          </p>

          {/* Minimal Filter Pills */}
          <div className={styles.filterPills} role="tablist" aria-label="Service Categories">
            {[
              { id: 'all', label: 'All Services' },
              { id: 'hospitality', label: 'Food & Dining' },
              { id: 'retail', label: 'Retail & Storefronts' },
              { id: 'services', label: 'Professional Services' },
              { id: 'students', label: 'Portfolios' },
              { id: 'interiors', label: 'Interior Design' },
              { id: 'photography', label: 'Photography' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`${styles.filterBtn} ${selectedFilter === tab.id ? styles.filterActive : ''}`}
                onClick={() => setSelectedFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {/* Services Grid */}
        <main
          className={`${styles.servicesGrid} ${
            filteredServices.length === 1 ? styles.singleServiceCentered : ''
          }`}
        >
          {filteredServices.map((service) => (
            <div key={service.id} className="gsap-service-card-item">
              <ServiceCard {...service} />
            </div>
          ))}
        </main>

        {/* Bottom Value Banner */}
        <section className={styles.valueBanner}>
          <div className={styles.valueContent}>
            <h2 className={styles.valueTitle}>
              Need custom integrations or an unlisted service?
            </h2>
            <p className={styles.valueSubtitle}>
              From custom portals to localized booking workflows, we build fast, clean web solutions with guaranteed 24-hour response.
            </p>
          </div>

          <Link to="/contact" className={styles.ctaBtn} id="services-bottom-cta">
            <span>Get in Touch →</span>
          </Link>
        </section>
      </div>
    </div>
  );
}
