import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import Logo from './Logo';
import styles from './Footer.module.css';

const CURRENT_YEAR = 2026;

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.topAccentBar} />

      <div className={`container ${styles.footerContainer}`}>
        {/* Brand Column */}
        <div className={styles.brandCol}>
          <Logo size="medium" />
          <p className={styles.brandMission}>
            Ayukam builds fast, modern, and mobile-first websites tailored for local businesses and independent creators.
          </p>
        </div>

        {/* Column 2: Navigation Links */}
        <div className={styles.linksCol}>
          <h4 className={styles.colTitle}>Navigation</h4>
          <ul className={styles.linksList}>
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <Link to="/services">Services</Link>
            </li>
            <li>
              <a href="/#about-us">About Us</a>
            </li>
            <li>
              <Link to="/our-work">Our Work</Link>
            </li>
            <li>
              <Link to="/contact">Contact</Link>
            </li>
            <li>
              <Link to="/terms">Terms &amp; Conditions</Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Website Development Services */}
        <div className={styles.linksCol}>
          <h4 className={styles.colTitle}>Services</h4>
          <ul className={styles.linksList}>
            <li>
              <Link to="/contact?type=hospitality">Food &amp; Hospitality</Link>
            </li>
            <li>
              <Link to="/contact?type=retail">Retail &amp; E-commerce</Link>
            </li>
            <li>
              <Link to="/contact?type=services">Professional Services</Link>
            </li>
            <li>
              <Link to="/contact?type=students">Student Portfolios</Link>
            </li>
            <li>
              <Link to="/contact?type=interiors">Interior Designers</Link>
            </li>
            <li>
              <Link to="/contact?type=photography">Wedding &amp; Photography</Link>
            </li>
          </ul>
        </div>

        {/* Column 4: Direct Contact */}
        <div className={styles.contactCol}>
          <h4 className={styles.colTitle}>Contact</h4>
          <div className={styles.contactItem}>
            <Mail size={16} className={styles.contactIcon} />
            <a href="mailto:ayukam99@gmail.com">ayukam99@gmail.com</a>
          </div>
          <div className={styles.contactItem}>
            <Phone size={16} className={styles.contactIcon} />
            <div className={styles.footerPhoneGroup}>
              <a href="tel:+919503956026">+91 9503956026</a>
              <span className={styles.footerPhoneDivider}>/</span>
              <a href="tel:+919226115976">+91 9226115976</a>
            </div>
          </div>
          <div className={styles.contactItem}>
            <MapPin size={16} className={styles.contactIcon} />
            <span>Opp. Rajgurunagar Sahakari Bank, Rajgurunagar, Khed, Pune – 410505</span>
          </div>
        </div>
      </div>

      {/* Sub-footer Bar */}
      <div className={styles.subFooter}>
        <div className={`container ${styles.subFooterContainer}`}>
          <div className={styles.copyright}>
            © {CURRENT_YEAR} Ayukam. All Rights Reserved.
          </div>
          <div className={styles.subFooterLinksGroup}>
            <Link to="/terms" className={styles.subFooterTermsLink}>
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
