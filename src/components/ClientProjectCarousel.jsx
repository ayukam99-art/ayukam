import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Video as VideoIcon,
  Image as ImageIcon,
  Trash2,
  ExternalLink,
  Layers,
  Sparkles
} from 'lucide-react';
import { formatClientLabel } from '../lib/clientMedia';
import styles from './ClientProjectCarousel.module.css';

export default function ClientProjectCarousel({
  clientFolder = 'client-1',
  assets = [],
  onOpenLightbox,
  isOwner = false,
  onOwnerDelete,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  const [failedIds, setFailedIds] = useState(() => new Set());
  const videoRef = useRef(null);

  // Filter out any broken or empty assets so blank slides NEVER appear
  const validAssets = (assets || []).filter(
    (a) => a && a.url && typeof a.url === 'string' && a.url.trim().length > 0 && !failedIds.has(a.id)
  );

  // Normalize index if assets change
  const totalSlides = validAssets.length;
  const safeIndex = totalSlides > 0 ? ((currentIndex % totalSlides) + totalSlides) % totalSlides : 0;
  const currentAsset = validAssets[safeIndex];

  const handleNext = useCallback(() => {
    if (totalSlides <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const handlePrev = useCallback(() => {
    if (totalSlides <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const handleSelectSlide = (idx) => {
    setCurrentIndex(idx);
  };

  // Keyboard navigation when focused
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      handleNext();
    }
  };

  // Autoplay functionality: advances every 5 seconds if multiple slides and not hovered
  useEffect(() => {
    if (totalSlides <= 1 || isHovered) return;
    const interval = setInterval(() => {
      handleNext();
    }, 5500);
    return () => clearInterval(interval);
  }, [totalSlides, isHovered, handleNext]);

  // Touch Swipe Handlers for mobile responsiveness
  const minSwipeDistance = 45;

  const onTouchStartHandler = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMoveHandler = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEndHandler = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    if (isLeftSwipe) {
      handleNext();
    } else if (isRightSwipe) {
      handlePrev();
    }
  };

  if (!validAssets || validAssets.length === 0) {
    return null;
  }

  const clientTitle = formatClientLabel(clientFolder);

  return (
    <div
      className={styles.carouselCard}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      aria-label={`${clientTitle} Showcase Carousel`}
    >
      {/* ================= CAROUSEL HEADER ================= */}
      <div className={styles.carouselHeader}>
        <div className={styles.headerLeft}>
          <div className={styles.clientBadge}>
            <Layers size={13} className={styles.badgeIcon} />
            <span>{clientTitle}</span>
          </div>
          <h3 className={styles.carouselHeading}>
            {currentAsset?.title || `${clientTitle} Project Showcase`}
          </h3>
        </div>

        <div className={styles.headerRight}>
          <span className={styles.itemCountBadge}>
            <Sparkles size={12} className={styles.sparkleIcon} />
            <span>
              {totalSlides} {totalSlides === 1 ? 'Media Asset' : 'Media Assets'}
            </span>
          </span>
          <span className={styles.slideCounterPill}>
            {safeIndex + 1} / {totalSlides}
          </span>
        </div>
      </div>

      {/* ================= MAIN MEDIA VIEWPORT ================= */}
      <div
        className={styles.viewport}
        onTouchStart={onTouchStartHandler}
        onTouchMove={onTouchMoveHandler}
        onTouchEnd={onTouchEndHandler}
      >
        <div className={styles.mediaStage}>
          {currentAsset?.media_type === 'video' ? (
            <div className={styles.videoWrapper}>
              <video
                ref={videoRef}
                src={currentAsset.url}
                className={styles.mediaVideo}
                controls
                playsInline
                preload="metadata"
              />
              <span className={styles.typeBadge}>
                <VideoIcon size={12} />
                <span>Client Demo Video</span>
              </span>
            </div>
          ) : (
            <div
              className={styles.imageWrapper}
              onClick={() => onOpenLightbox && onOpenLightbox(currentAsset)}
              title="Click to view full resolution"
            >
              <img
                src={currentAsset.url}
                alt={currentAsset.title || `${clientTitle} Screenshot`}
                loading="lazy"
                className={styles.mediaImg}
                onError={() => {
                  console.warn('Image failed to load, removing from carousel:', currentAsset.url);
                  setFailedIds((prev) => new Set([...prev, currentAsset.id]));
                }}
              />
              <div className={styles.imageOverlayGradient} />
            </div>
          )}

          {/* Top Right Quick Actions: Fullscreen Lightbox & Delete */}
          <div className={styles.topRightActions}>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => onOpenLightbox && onOpenLightbox(currentAsset)}
              title="Expand full screen"
              aria-label="Expand full screen"
            >
              <Maximize2 size={15} />
            </button>

            {isOwner && currentAsset?.source === 'supabase' && onOwnerDelete && (
              <button
                type="button"
                className={`${styles.actionBtn} ${styles.actionBtnDelete}`}
                onClick={(e) => onOwnerDelete(currentAsset.id, e)}
                title="Delete asset (Owner Admin)"
                aria-label="Delete asset"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>

          {/* Navigation Arrows (Only shown if more than 1 asset) */}
          {totalSlides > 1 && (
            <>
              <button
                type="button"
                className={`${styles.navBtn} ${styles.navBtnPrev}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                aria-label="Previous slide"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                type="button"
                className={`${styles.navBtn} ${styles.navBtnNext}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                aria-label="Next slide"
              >
                <ChevronRight size={22} />
              </button>
            </>
          )}

          {/* Bottom Caption & Interactive Indicators */}
          <div className={styles.bottomMetaBar}>
            <div className={styles.bottomCaption}>
              <span className={styles.captionCategory}>
                {currentAsset?.media_type === 'video' ? 'Software Walkthrough' : 'Production Interface'}
              </span>
              <p className={styles.captionTitle}>{currentAsset?.title}</p>
            </div>

            {totalSlides > 1 && (
              <div className={styles.dotsTrack} role="tablist" aria-label="Slide indicators">
                {validAssets.map((item, idx) => (
                  <button
                    key={item.id || idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIndex}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`${styles.dotIndicator} ${idx === safeIndex ? styles.dotIndicatorActive : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectSlide(idx);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= THUMBNAIL PREVIEW STRIP ================= */}
      {/* Displays all photos/videos for this client folder at a glance */}
      {totalSlides > 1 && (
        <div className={styles.thumbStrip}>
          {validAssets.map((item, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={item.id || idx}
                type="button"
                className={`${styles.thumbBtn} ${isActive ? styles.thumbBtnActive : ''}`}
                onClick={() => handleSelectSlide(idx)}
                aria-label={`View ${item.title || `slide ${idx + 1}`}`}
              >
                {item.media_type === 'video' ? (
                  <div className={styles.thumbVideoPlaceholder}>
                    <VideoIcon size={14} />
                  </div>
                ) : (
                  <img
                    src={item.url}
                    alt={`Thumbnail ${idx + 1}`}
                    className={styles.thumbImg}
                    loading="lazy"
                    onError={() => {
                      setFailedIds((prev) => new Set([...prev, item.id]));
                    }}
                  />
                )}
                {isActive && <div className={styles.thumbActiveBadge} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}