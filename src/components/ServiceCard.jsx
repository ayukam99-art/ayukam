import React from 'react';
import styles from './ServiceCard.module.css';

export default function ServiceCard({
  id: _id,
  icon: Icon,
  archetype: _archetype,
  title,
  subcategories,
  tagline: _tagline,
  description,
  features: _features = [],
  targetType: _targetType,
  badge: _badge = 'Custom Website',
}) {
  return (
    <div className={styles.cardContainer}>
      <div className={styles.cardTop}>
        <div className={styles.iconBadge}>
          {Icon && <Icon size={22} className={styles.categoryIcon} />}
        </div>
      </div>

      <h3 className={styles.title}>{title}</h3>

      {subcategories && (
        <p className={styles.subcategoriesText}>
          {Array.isArray(subcategories) ? subcategories.join(' · ') : subcategories}
        </p>
      )}

      <p className={styles.description}>{description}</p>
    </div>
  );
}
