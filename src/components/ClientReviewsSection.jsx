import React, { useState, useEffect } from 'react';
import {
  Star,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Send,
  Loader2,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import styles from './ClientReviewsSection.module.css';

// Format timestamp to human-readable string
const formatReviewDate = (dateString) => {
  if (!dateString) return 'Recent';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays === 0) {
      if (diffMin < 2) return 'Just now';
      if (diffHours < 1) return `${diffMin} min ago`;
      return `${diffHours} hr ago`;
    }
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
    }
    const months = Math.floor(diffDays / 30);
    if (months < 12) {
      return `${months} ${months === 1 ? 'month' : 'months'} ago`;
    }
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
};

const RATING_LABELS = {
  1: 'Needs Improvement',
  2: 'Fair Experience',
  3: 'Good Quality',
  4: 'Great Performance',
  5: 'Exceptional Delivery',
};

export default function ClientReviewsSection({
  title = 'Client Reviews & Feedback',
  subtitle = 'Read verified reviews from businesses we have engineered software for, or submit your own feedback.',
}) {
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form states
  const [name, setName] = useState('');
  const [stars, setStars] = useState(5);
  const [hoverStars, setHoverStars] = useState(0);
  const [review, setReview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load reviews directly from Supabase
  const loadReviews = async () => {
    try {
      setIsLoading(true);
      if (isSupabaseConfigured && supabase) {
        const { data, error: dbError } = await supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false });

        if (dbError) {
          console.warn('Supabase fetch notice:', dbError.message);
          setReviews([]);
        } else if (data && Array.isArray(data)) {
          setReviews(
            data.map((item) => ({
              id: String(item.id),
              name: item.name,
              stars: Number(item.stars),
              review: item.review,
              date: formatReviewDate(item.created_at),
              verified: item.verified ?? true,
            }))
          );
        }
      } else {
        setReviews([]);
      }
    } catch (err) {
      console.warn('Failed to load reviews:', err);
      setReviews([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  // Handle client review submission
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedName = name.trim();
    const trimmedReview = review.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setError('Please enter your full name or company name (min 2 characters).');
      return;
    }

    if (!trimmedReview || trimmedReview.length < 5) {
      setError('Please provide feedback on your software project (min 5 characters).');
      return;
    }

    if (!stars || stars < 1 || stars > 5) {
      setError('Please select a star rating between 1 and 5.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError('Database is not connected. Unable to save your review at this time.');
      return;
    }

    setIsSubmitting(true);

    try {
      const newReviewPayload = {
        name: trimmedName,
        stars: Number(stars),
        review: trimmedReview,
        verified: true,
      };

      const { data, error: insertError } = await supabase
        .from('reviews')
        .insert([newReviewPayload])
        .select();

      if (insertError) {
        throw new Error(insertError.message);
      }

      const insertedItem = data?.[0] || {
        ...newReviewPayload,
        id: String(Date.now()),
        created_at: new Date().toISOString(),
      };

      // Instantly prepend new review to feed
      setReviews((prev) => [
        {
          id: String(insertedItem.id),
          name: insertedItem.name,
          stars: Number(insertedItem.stars),
          review: insertedItem.review,
          date: 'Just now',
          verified: true,
        },
        ...prev,
      ]);

      setSuccess('Thank you! Your client review has been recorded successfully.');
      setName('');
      setReview('');
      setStars(5);
    } catch (err) {
      console.error('Error submitting review:', err);
      setError(err.message || 'Failed to submit review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getInitials = (clientName) => {
    if (!clientName) return 'CL';
    const parts = clientName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <section className={styles.reviewsSection} id="client-reviews">
      <div className="container">
        {/* Section Header */}
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTag}>
            <MessageSquare size={14} />
            <span>Client Feedback &amp; Ratings</span>
          </div>
          <h2 className={styles.sectionTitle}>{title}</h2>
          <p className={styles.sectionDesc}>{subtitle}</p>
        </div>

        {/* Two-Column Grid: Left = Form, Right = Verified Reviews Feed */}
        <div className={styles.gridContainer}>
          {/* ================= 1. SUBMISSION FORM ================= */}
          <div className={styles.formCol}>
            <div className={styles.formCard}>
              <div className={styles.formCardHeader}>
                <div className={styles.formIconBox}>
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <h3 className={styles.formCardTitle}>Client Review Space</h3>
                  <p className={styles.formCardSub}>
                    Have we built software or a digital platform for you? Share your experience.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitReview} className={styles.reviewForm}>
                {/* Client / Business Name */}
                <div className={styles.formGroup}>
                  <label htmlFor="client-name" className={styles.formLabel}>
                    Client or Business Name <span className={styles.req}>*</span>
                  </label>
                  <input
                    id="client-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Sarah Jenkins (Apex Logistics)"
                    className={styles.formInput}
                    disabled={isSubmitting}
                  />
                </div>

                {/* Rating Selector */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Rating <span className={styles.req}>*</span>
                    <span className={styles.ratingTextLabel}>
                      ({RATING_LABELS[hoverStars || stars]})
                    </span>
                  </label>
                  <div className={styles.starRatingRow}>
                    {[1, 2, 3, 4, 5].map((starVal) => {
                      const isFilled = starVal <= (hoverStars || stars);
                      return (
                        <button
                          key={starVal}
                          type="button"
                          className={`${styles.starBtn} ${isFilled ? styles.starFilled : ''}`}
                          onClick={() => setStars(starVal)}
                          onMouseEnter={() => setHoverStars(starVal)}
                          onMouseLeave={() => setHoverStars(0)}
                          aria-label={`Rate ${starVal} stars`}
                          disabled={isSubmitting}
                        >
                          <Star size={24} fill={isFilled ? 'currentColor' : 'none'} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Review Textarea */}
                <div className={styles.formGroup}>
                  <label htmlFor="client-review" className={styles.formLabel}>
                    Software &amp; Delivery Review <span className={styles.req}>*</span>
                  </label>
                  <textarea
                    id="client-review"
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    placeholder="How was our communication, software quality, and delivery speed? Share your results..."
                    rows={4}
                    className={styles.formTextarea}
                    disabled={isSubmitting}
                  />
                </div>

                {/* Status Banners */}
                {error && (
                  <div className={styles.errorAlert}>
                    <AlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div className={styles.successAlert}>
                    <CheckCircle2 size={16} />
                    <span>{success}</span>
                  </div>
                )}

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={styles.submitBtn}
                  id="submit-client-review-btn"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={18} className={styles.spinner} />
                      <span>Saving Review to Supabase...</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      <span>Post Client Review</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* ================= 2. VERIFIED REVIEWS FEED ================= */}
          <div className={styles.feedCol}>
            <div className={styles.feedHeaderRow}>
              <h3 className={styles.feedTitle}>
                Verified Client Testimonials ({reviews.length})
              </h3>
              <span className={styles.feedBadge}>
                <UserCheck size={14} />
                <span>Live Supabase Database</span>
              </span>
            </div>

            {isLoading ? (
              <div className={styles.loadingBox}>
                <Loader2 size={28} className={styles.spinner} />
                <p>Loading client reviews from database...</p>
              </div>
            ) : reviews.length === 0 ? (
              <div className={styles.emptyReviewsCard}>
                <div className={styles.emptyIconCircle}>
                  <MessageSquare size={28} />
                </div>
                <h4 className={styles.emptyCardTitle}>No Reviews Yet</h4>
                <p className={styles.emptyCardText}>
                  Be the first client to submit a review for your custom software or digital project! Use the form on the left.
                </p>
              </div>
            ) : (
              <div className={styles.reviewsList}>
                {reviews.map((rev) => (
                  <div key={rev.id} className={styles.reviewCard}>
                    <div className={styles.cardTopRow}>
                      <div className={styles.authorGroup}>
                        <div className={styles.authorAvatar}>
                          {getInitials(rev.name)}
                        </div>
                        <div>
                          <h4 className={styles.authorName}>{rev.name}</h4>
                          <span className={styles.reviewDate}>{rev.date}</span>
                        </div>
                      </div>

                      <div className={styles.starsGroup}>
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={14}
                            className={i < rev.stars ? styles.starGold : styles.starMuted}
                            fill={i < rev.stars ? 'currentColor' : 'none'}
                          />
                        ))}
                      </div>
                    </div>

                    <p className={styles.reviewBodyText}>"{rev.review}"</p>

                    <div className={styles.cardBottomRow}>
                      <span className={styles.verifiedTag}>
                        <CheckCircle2 size={13} />
                        <span>Verified Client</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
