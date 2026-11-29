import React, { useState, useEffect, useRef } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  Video as VideoIcon,
  X,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Plus
} from 'lucide-react';
import { uploadToCloudinary, isCloudinaryConfigured } from '../lib/cloudinary';
import { fetchMediaFromSupabase, saveMediaToSupabase, deleteMediaFromSupabase } from '../lib/media';
import styles from './MediaGallery.module.css';

export const DEFAULT_WORK_CATEGORIES = [
  { id: 'all', label: 'All Projects' },
  { id: 'software', label: 'Client Software' },
  { id: 'web_apps', label: 'Web Applications' },
  { id: 'saas', label: 'SaaS & Dashboards' },
  { id: 'ecommerce', label: 'E-Commerce' },
  { id: 'services', label: 'Business Systems' },
  { id: 'portfolio', label: 'Portfolios' },
  { id: 'general', label: 'General' },
];

export default function MediaGallery({
  title = 'Our Work & Client Software',
  subtitle = 'Live software applications, dashboards, and digital solutions delivered for our clients.',
  sectionTag = 'Client Software Showcase',
  categories = DEFAULT_WORK_CATEGORIES,
  uploadTriggerLabel = 'Add Client Software',
  emptyTitle = 'No Client Software Added Yet',
  emptyDesc = 'Upload client software screenshots or demo videos to Cloudinary. The link will be stored in Supabase and displayed here automatically.',
}) {
  const [mediaList, setMediaList] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeLightboxMedia, setActiveLightboxMedia] = useState(null);

  // Upload Form State
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaCategory, setMediaCategory] = useState('software');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  // Fallback credentials if not present in .env
  const [cloudName, setCloudName] = useState(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '');
  const [uploadPreset, setUploadPreset] = useState(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '');

  const fileInputRef = useRef(null);

  // Load media from Supabase
  const loadMedia = async () => {
    try {
      setIsLoading(true);
      const data = await fetchMediaFromSupabase(selectedCategory);
      setMediaList(data);
    } catch (err) {
      console.warn('Could not load media:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMedia();
  }, [selectedCategory]);

  // Handle file selection
  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    setUploadError('');

    // Generate local preview URL
    const previewUrl = URL.createObjectURL(selected);
    setFilePreview(previewUrl);

    // Auto-fill title from filename if empty
    if (!mediaTitle) {
      const cleanName = selected.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setMediaTitle(cleanName);
    }
  };

  // Perform Cloudinary Upload -> Supabase Insert
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setUploadError('Please select an image or video file.');
      return;
    }

    const currentCloudName = cloudName.trim();
    const currentPreset = uploadPreset.trim();

    if (!currentCloudName || !currentPreset) {
      setUploadError('Please provide your Cloudinary Cloud Name and Upload Preset.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError('');
    setUploadSuccess('');

    try {
      // 1. Upload to Cloudinary
      const cloudinaryAsset = await uploadToCloudinary(
        file,
        (progress) => setUploadProgress(progress),
        { cloudName: currentCloudName, uploadPreset: currentPreset }
      );

      // 2. Save secure link into Supabase
      const isVideo = file.type.startsWith('video/') || cloudinaryAsset.resourceType === 'video';
      const savedRow = await saveMediaToSupabase({
        title: mediaTitle.trim() || file.name,
        description: '',
        url: cloudinaryAsset.url,
        publicId: cloudinaryAsset.publicId,
        mediaType: isVideo ? 'video' : 'image',
        category: mediaCategory,
      });

      setUploadSuccess('Uploaded to Cloudinary and link stored in Supabase successfully!');
      
      // Reset form
      setFile(null);
      setFilePreview('');
      setMediaTitle('');
      setUploadProgress(0);

      // Refresh media list
      if (savedRow) {
        setMediaList((prev) => [savedRow, ...prev]);
      } else {
        await loadMedia();
      }

      // Close modal after brief confirmation
      setTimeout(() => {
        setIsModalOpen(false);
        setUploadSuccess('');
      }, 1400);
    } catch (err) {
      console.error('Upload pipeline failed:', err);
      setUploadError(err.message || 'Upload failed. Please check your Cloudinary configuration.');
    } finally {
      setIsUploading(false);
    }
  };

  // Delete media item from Supabase
  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to remove this media item from the website?')) {
      return;
    }

    try {
      await deleteMediaFromSupabase(id);
      setMediaList((prev) => prev.filter((item) => item.id !== id));
      if (activeLightboxMedia?.id === id) {
        setActiveLightboxMedia(null);
      }
    } catch (err) {
      alert(`Could not delete item: ${err.message}`);
    }
  };

  return (
    <section className={styles.gallerySection}>
      <div className="container">
        {/* Section Header */}
        <div className={styles.headerRow}>
          <div>
            <div className={styles.sectionTag}>
              <ImageIcon size={14} />
              <span>{sectionTag}</span>
            </div>
            <h2 className={styles.sectionTitle}>{title}</h2>
            <p className={styles.sectionDesc}>{subtitle}</p>
          </div>

          <button
            type="button"
            className={styles.uploadTriggerBtn}
            onClick={() => setIsModalOpen(true)}
            id="open-media-upload-btn"
          >
            <Plus size={16} />
            <span>{uploadTriggerLabel}</span>
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className={styles.filterRow}>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`${styles.filterPill} ${selectedCategory === cat.id ? styles.filterPillActive : ''}`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Media Grid */}
        <div className={styles.mediaContainer}>
          {isLoading ? (
            <div className={styles.loadingState}>
              <Loader2 size={32} className={styles.spinner} />
              <p>Fetching media from database...</p>
            </div>
          ) : mediaList.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIconBox}>
                <UploadCloud size={32} />
              </div>
              <h3 className={styles.emptyTitle}>{emptyTitle}</h3>
              <p className={styles.emptyDesc}>
                {emptyDesc}
              </p>
              <button
                type="button"
                className={styles.emptyUploadBtn}
                onClick={() => setIsModalOpen(true)}
              >
                <Plus size={16} />
                <span>{uploadTriggerLabel}</span>
              </button>
            </div>
          ) : (
            <div className={styles.mediaGrid}>
              {mediaList.map((item) => (
                <div
                  key={item.id}
                  className={styles.mediaCard}
                  onClick={() => setActiveLightboxMedia(item)}
                >
                  <div className={styles.mediaMediaWrap}>
                    {item.media_type === 'video' ? (
                      <div className={styles.videoThumbnailWrapper}>
                        <video
                          src={item.url}
                          className={styles.videoPlayer}
                          muted
                          preload="metadata"
                          playsInline
                        />
                        <span className={styles.videoBadge}>
                          <VideoIcon size={12} />
                          <span>Video</span>
                        </span>
                      </div>
                    ) : (
                      <img
                        src={item.url}
                        alt={item.title || 'Ayukam media item'}
                        loading="lazy"
                        className={styles.mediaImage}
                      />
                    )}

                    {/* Delete button overlay */}
                    <button
                      type="button"
                      className={styles.deleteBtn}
                      title="Delete from Supabase"
                      onClick={(e) => handleDelete(item.id, e)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className={styles.mediaInfo}>
                    <h4 className={styles.mediaCardTitle}>{item.title || 'Untitled'}</h4>
                    <span className={styles.mediaCategoryBadge}>
                      {item.category || 'General'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ================= UPLOAD MODAL ================= */}
      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => !isUploading && setIsModalOpen(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div className={styles.modalTitleBox}>
                <UploadCloud size={20} className={styles.modalHeaderIcon} />
                <h3 className={styles.modalTitle}>Upload Media to Cloudinary</h3>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => !isUploading && setIsModalOpen(false)}
                disabled={isUploading}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className={styles.modalForm}>
              {/* File Dropzone */}
              <div
                className={`${styles.dropzone} ${file ? styles.dropzoneHasFile : ''}`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                  disabled={isUploading}
                />

                {filePreview ? (
                  <div className={styles.previewBox}>
                    {file?.type.startsWith('video/') ? (
                      <video src={filePreview} className={styles.previewMedia} controls />
                    ) : (
                      <img src={filePreview} alt="Upload preview" className={styles.previewMedia} />
                    )}
                    <span className={styles.changeFilePrompt}>Click to choose a different file</span>
                  </div>
                ) : (
                  <div className={styles.dropzonePrompt}>
                    <UploadCloud size={32} className={styles.dropzoneIcon} />
                    <span className={styles.dropzoneMainText}>Click or drag image or video here</span>
                    <span className={styles.dropzoneSubText}>Supports JPG, PNG, WEBP, MP4, WEBM</span>
                  </div>
                )}
              </div>

              {/* Title Input */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Title / Caption</label>
                <input
                  type="text"
                  value={mediaTitle}
                  onChange={(e) => setMediaTitle(e.target.value)}
                  placeholder="e.g. Modern Restaurant Cafe Menu Website"
                  className={styles.formInput}
                  disabled={isUploading}
                />
              </div>

              {/* Category Dropdown */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Category</label>
                <select
                  value={mediaCategory}
                  onChange={(e) => setMediaCategory(e.target.value)}
                  className={styles.formSelect}
                  disabled={isUploading}
                >
                  {categories
                    .filter((c) => c.id !== 'all')
                    .map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  {/* Keep fallback options in case user customizes categories */}
                  <option value="software">Client Software</option>
                  <option value="general">General</option>
                </select>
              </div>

              {/* Cloudinary Credentials Config (shows inputs if not configured in .env) */}
              {!isCloudinaryConfigured && (
                <div className={styles.credentialsBox}>
                  <p className={styles.credentialsNotice}>
                    <strong>Cloudinary Setup:</strong> Enter your credentials below or add them to <code>.env</code> as <code>VITE_CLOUDINARY_CLOUD_NAME</code> and <code>VITE_CLOUDINARY_UPLOAD_PRESET</code>.
                  </p>
                  <div className={styles.credentialsGrid}>
                    <div>
                      <label className={styles.formMiniLabel}>Cloud Name</label>
                      <input
                        type="text"
                        placeholder="e.g. dxyz123"
                        value={cloudName}
                        onChange={(e) => setCloudName(e.target.value)}
                        className={styles.formInputMini}
                        disabled={isUploading}
                      />
                    </div>
                    <div>
                      <label className={styles.formMiniLabel}>Unsigned Upload Preset</label>
                      <input
                        type="text"
                        placeholder="e.g. ayukam_preset"
                        value={uploadPreset}
                        onChange={(e) => setUploadPreset(e.target.value)}
                        className={styles.formInputMini}
                        disabled={isUploading}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Upload Progress Bar */}
              {isUploading && (
                <div className={styles.progressContainer}>
                  <div className={styles.progressHeader}>
                    <span>Uploading to Cloudinary...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className={styles.progressBarTrack}>
                    <div
                      className={styles.progressBarFill}
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Error & Success Messages */}
              {uploadError && (
                <div className={styles.errorAlert}>
                  <AlertCircle size={16} />
                  <span>{uploadError}</span>
                </div>
              )}

              {uploadSuccess && (
                <div className={styles.successAlert}>
                  <CheckCircle2 size={16} />
                  <span>{uploadSuccess}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isUploading || !file}
                className={styles.submitUploadBtn}
              >
                {isUploading ? (
                  <>
                    <Loader2 size={16} className={styles.spinner} />
                    <span>Processing ({uploadProgress}%)...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud size={16} />
                    <span>Upload &amp; Save to Supabase</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= LIGHTBOX MODAL ================= */}
      {activeLightboxMedia && (
        <div className={styles.lightboxOverlay} onClick={() => setActiveLightboxMedia(null)}>
          <div className={styles.lightboxContent} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.lightboxCloseBtn}
              onClick={() => setActiveLightboxMedia(null)}
              aria-label="Close"
            >
              <X size={20} />
            </button>

            {activeLightboxMedia.media_type === 'video' ? (
              <video
                src={activeLightboxMedia.url}
                controls
                autoPlay
                className={styles.lightboxMedia}
              />
            ) : (
              <img
                src={activeLightboxMedia.url}
                alt={activeLightboxMedia.title}
                className={styles.lightboxMedia}
              />
            )}

            <div className={styles.lightboxFooter}>
              <div>
                <h4 className={styles.lightboxTitle}>{activeLightboxMedia.title || 'Untitled'}</h4>
                <span className={styles.lightboxTag}>{activeLightboxMedia.category}</span>
              </div>
              <a
                href={activeLightboxMedia.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.directLinkBtn}
              >
                <span>Direct Link</span>
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
