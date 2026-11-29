import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Laptop,
  Image as ImageIcon,
  Video as VideoIcon,
  X,
  ExternalLink,
  Loader2,
  Lock,
  Plus,
  Trash2,
  UploadCloud,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { analyzeAndFetchClientAssets, formatClientLabel } from '../lib/clientMedia';
import { uploadToCloudinary, isCloudinaryConfigured } from '../lib/cloudinary';
import { saveMediaToSupabase, deleteMediaFromSupabase } from '../lib/media';
import styles from './ClientWorkGallery.module.css';

export default function ClientWorkGallery({
  title = 'Our Work & Client Software',
  subtitle = 'Explore software architectures, client dashboards, and digital platforms delivered for our clients.',
}) {
  const [searchParams] = useSearchParams();
  // Owner mode is only unlocked if ?admin=true or ?owner=true is passed in URL
  const isOwner = searchParams.get('admin') === 'true' || searchParams.get('owner') === 'true';

  const [allAssets, setAllAssets] = useState([]);
  const [activeClients, setActiveClients] = useState([{ id: 'all', label: 'All Projects', count: 0 }]);
  const [selectedClient, setSelectedClient] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [activeLightbox, setActiveLightbox] = useState(null);

  // Owner Upload Modal State
  const [isOwnerModalOpen, setIsOwnerModalOpen] = useState(false);
  const [ownerModeTab, setOwnerModeTab] = useState('upload'); // 'upload' or 'link'
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [existingUrlInput, setExistingUrlInput] = useState('');
  const [clientFolderInput, setClientFolderInput] = useState('client-1');
  const [customTitle, setCustomTitle] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  // Fetch and analyze client assets
  const loadClientWork = async () => {
    try {
      setIsLoading(true);
      const { assets, activeClients: detectedClients } = await analyzeAndFetchClientAssets();
      setAllAssets(assets);
      setActiveClients(detectedClients);
    } catch (err) {
      console.warn('Could not load client work:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClientWork();
  }, []);

  // Filter assets based on active client tab
  const displayedAssets = selectedClient === 'all'
    ? allAssets
    : allAssets.filter((a) => a.clientFolder === selectedClient);

  // Owner file selection
  const handleOwnerFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setUploadError('');
    setFilePreview(URL.createObjectURL(selected));
    if (!customTitle) {
      const cleanName = selected.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setCustomTitle(cleanName);
    }
  };

  // Owner Upload or Link Submit
  const handleOwnerUploadSubmit = async (e) => {
    e.preventDefault();
    const cleanClientKey = clientFolderInput.trim().toLowerCase() || 'client-1';

    if (ownerModeTab === 'link') {
      const rawInput = existingUrlInput.trim();
      if (!rawInput) {
        setUploadError('Please provide a Cloudinary secure URL or Public ID.');
        return;
      }

      setIsUploading(true);
      setUploadError('');
      setUploadSuccess('');

      try {
        const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'paocxqsa';
        let finalUrl = rawInput;
        let publicId = rawInput;

        if (rawInput.startsWith('http://') || rawInput.startsWith('https://')) {
          finalUrl = rawInput;
          const match = rawInput.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/);
          if (match) publicId = match[1];
        } else {
          // Public ID was passed
          publicId = rawInput;
          finalUrl = `https://res.cloudinary.com/${cloudName}/image/upload/${rawInput}`;
        }

        const isVideo = finalUrl.includes('/video/') || finalUrl.endsWith('.mp4');
        const fallbackTitle = customTitle.trim() || publicId.split('/').pop().replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');

        await saveMediaToSupabase({
          title: fallbackTitle.charAt(0).toUpperCase() + fallbackTitle.slice(1),
          description: `Client software project under ${cleanClientKey}`,
          url: finalUrl,
          publicId,
          mediaType: isVideo ? 'video' : 'image',
          category: cleanClientKey,
        });

        setUploadSuccess(`Added image to ${cleanClientKey} successfully!`);
        setExistingUrlInput('');
        setCustomTitle('');
        await loadClientWork();

        setTimeout(() => {
          setIsOwnerModalOpen(false);
          setUploadSuccess('');
        }, 1200);
      } catch (err) {
        console.error('Failed to link Cloudinary image:', err);
        setUploadError(err.message || 'Could not link image.');
      } finally {
        setIsUploading(false);
      }
      return;
    }

    // Tab is 'upload'
    if (!file) {
      setUploadError('Please choose a file to upload.');
      return;
    }

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      setUploadError('Cloudinary credentials missing in .env configuration.');
      return;
    }

    setIsUploading(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      // Upload to Cloudinary with folder prefix
      const cldAsset = await uploadToCloudinary(
        file,
        null,
        { cloudName, uploadPreset }
      );

      const isVideo = file.type.startsWith('video/') || cldAsset.resourceType === 'video';

      // Save into Supabase media table
      await saveMediaToSupabase({
        title: customTitle.trim() || file.name,
        description: `Client software project under ${cleanClientKey}`,
        url: cldAsset.url,
        publicId: cldAsset.publicId,
        mediaType: isVideo ? 'video' : 'image',
        category: cleanClientKey,
      });

      setUploadSuccess(`Successfully uploaded to ${cleanClientKey} and saved in database!`);
      setFile(null);
      setFilePreview('');
      setCustomTitle('');

      // Refresh list
      await loadClientWork();

      setTimeout(() => {
        setIsOwnerModalOpen(false);
        setUploadSuccess('');
      }, 1200);
    } catch (err) {
      console.error('Owner upload failed:', err);
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  // Owner Delete Action
  const handleOwnerDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this client asset from the website database?')) return;
    try {
      await deleteMediaFromSupabase(id);
      await loadClientWork();
      if (activeLightbox?.id === id) setActiveLightbox(null);
    } catch (err) {
      alert(`Could not delete asset: ${err.message}`);
    }
  };

  return (
    <section className={styles.gallerySection}>
      <div className="container">
        {/* ================= HEADER ROW ================= */}
        <div className={styles.headerRow}>
          <div>
            <div className={styles.sectionTag}>
              <Laptop size={14} />
              <span>Client Software Architecture</span>
            </div>
            <h2 className={styles.sectionTitle}>{title}</h2>
            <p className={styles.sectionDesc}>{subtitle}</p>
          </div>

          {/* Owner Mode Actions (Completely hidden from public visitors) */}
          {isOwner && (
            <div className={styles.ownerControls}>
              <span className={styles.ownerBadge}>
                <Lock size={12} />
                <span>Owner Admin Mode</span>
              </span>
              <button
                type="button"
                className={styles.ownerUploadBtn}
                onClick={() => setIsOwnerModalOpen(true)}
              >
                <Plus size={15} />
                <span>Upload to Client Folder</span>
              </button>
            </div>
          )}
        </div>

        {/* ================= DYNAMIC CLIENT TABS ================= */}
        {/* Only displays clients that actually have assets present */}
        {activeClients.length > 1 && (
          <div className={styles.clientTabsRow}>
            {activeClients.map((client) => {
              const isActive = selectedClient === client.id;
              return (
                <button
                  key={client.id}
                  type="button"
                  className={`${styles.clientTab} ${isActive ? styles.clientTabActive : ''}`}
                  onClick={() => setSelectedClient(client.id)}
                >
                  <span>{client.label}</span>
                  {client.count !== undefined && (
                    <span className={styles.tabCountBadge}>{client.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* ================= ASSETS GRID ================= */}
        <div className={styles.gridContainer}>
          {isLoading ? (
            <div className={styles.loadingState}>
              <Loader2 size={32} className={styles.spinner} />
              <p>Scanning client folders in cloud &amp; database...</p>
            </div>
          ) : displayedAssets.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIconBox}>
                <ImageIcon size={32} />
              </div>
              <h3 className={styles.emptyTitle}>Client Software Being Prepared</h3>
              <p className={styles.emptyDesc}>
                We are currently staging project snapshots and software walk-throughs for this client. Check back shortly or contact our team for a private live walkthrough.
              </p>
            </div>
          ) : (
            <div className={styles.mediaGrid}>
              {displayedAssets.map((asset) => (
                <div
                  key={asset.id}
                  className={styles.mediaCard}
                  onClick={() => setActiveLightbox(asset)}
                >
                  <div className={styles.mediaMediaWrap}>
                    {asset.media_type === 'video' ? (
                      <div className={styles.videoThumbnailWrapper}>
                        <video
                          src={asset.url}
                          className={styles.videoPlayer}
                          muted
                          preload="metadata"
                          playsInline
                        />
                        <span className={styles.videoBadge}>
                          <VideoIcon size={12} />
                          <span>Demo Video</span>
                        </span>
                      </div>
                    ) : (
                      <img
                        src={asset.url}
                        alt={asset.title}
                        loading="lazy"
                        className={styles.mediaImage}
                      />
                    )}

                    {/* Owner-only Delete Button */}
                    {isOwner && asset.source === 'supabase' && (
                      <button
                        type="button"
                        className={styles.deleteBtn}
                        title="Delete asset (Owner)"
                        onClick={(e) => handleOwnerDelete(asset.id, e)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>

                  <div className={styles.mediaInfo}>
                    <h4 className={styles.mediaCardTitle}>{asset.title}</h4>
                    <span className={styles.clientFolderBadge}>
                      {formatClientLabel(asset.clientFolder)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ================= LIGHTBOX PREVIEW MODAL ================= */}
      {activeLightbox && (
        <div className={styles.lightboxOverlay} onClick={() => setActiveLightbox(null)}>
          <div className={styles.lightboxCard} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.closeLightboxBtn}
              onClick={() => setActiveLightbox(null)}
              aria-label="Close Preview"
            >
              <X size={20} />
            </button>

            <div className={styles.lightboxMediaBox}>
              {activeLightbox.media_type === 'video' ? (
                <video
                  src={activeLightbox.url}
                  controls
                  autoPlay
                  className={styles.lightboxVideo}
                />
              ) : (
                <img
                  src={activeLightbox.url}
                  alt={activeLightbox.title}
                  className={styles.lightboxImage}
                />
              )}
            </div>

            <div className={styles.lightboxFooter}>
              <div>
                <span className={styles.lightboxClientBadge}>
                  {formatClientLabel(activeLightbox.clientFolder)}
                </span>
                <h3 className={styles.lightboxTitle}>{activeLightbox.title}</h3>
              </div>
              <a
                href={activeLightbox.url}
                target="_blank"
                rel="noreferrer"
                className={styles.lightboxOpenBtn}
              >
                <span>View Full Resolution</span>
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ================= OWNER-ONLY UPLOAD MODAL ================= */}
      {isOwner && isOwnerModalOpen && (
        <div className={styles.lightboxOverlay} onClick={() => !isUploading && setIsOwnerModalOpen(false)}>
          <div className={styles.ownerModalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.ownerModalHeader}>
              <div>
                <h3 className={styles.ownerModalTitle}>Add Client Software Asset</h3>
                <p className={styles.ownerModalSub}>Protected Owner Mode</p>
              </div>
              <button
                type="button"
                className={styles.closeLightboxBtn}
                onClick={() => !isUploading && setIsOwnerModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            {/* Mode Selector: Upload vs Link Existing */}
            <div className={styles.ownerTabSelector}>
              <button
                type="button"
                className={`${styles.ownerTabBtn} ${ownerModeTab === 'link' ? styles.ownerTabActive : ''}`}
                onClick={() => setOwnerModeTab('link')}
              >
                Link Cloudinary Image / URL
              </button>
              <button
                type="button"
                className={`${styles.ownerTabBtn} ${ownerModeTab === 'upload' ? styles.ownerTabActive : ''}`}
                onClick={() => setOwnerModeTab('upload')}
              >
                Upload New File
              </button>
            </div>

            <form onSubmit={handleOwnerUploadSubmit} className={styles.ownerForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Target Client Folder</label>
                <input
                  type="text"
                  value={clientFolderInput}
                  onChange={(e) => setClientFolderInput(e.target.value)}
                  placeholder="e.g. client-1, client-2, client-3"
                  className={styles.formInput}
                  required
                />
              </div>

              {ownerModeTab === 'link' ? (
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Cloudinary Image URL or Public ID</label>
                  <input
                    type="text"
                    value={existingUrlInput}
                    onChange={(e) => setExistingUrlInput(e.target.value)}
                    placeholder="e.g. https://res.cloudinary.com/paocxqsa/image/upload/... or client-1/screenshot"
                    className={styles.formInput}
                    required
                  />
                  <span className={styles.inputHelperText}>
                    Paste the direct URL from Cloudinary Media Library for your uploaded image.
                  </span>
                </div>
              ) : (
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>File (Image or Video)</label>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleOwnerFileChange}
                    className={styles.fileInput}
                    required
                  />
                  {filePreview && (
                    <div className={styles.filePreviewWrapper}>
                      <img src={filePreview} alt="Preview" className={styles.filePreviewImg} />
                    </div>
                  )}
                </div>
              )}

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Software Project Title (Optional)</label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Real-Time Operations Portal"
                  className={styles.formInput}
                />
              </div>

              {uploadError && (
                <div className={styles.errorAlert}>
                  <AlertCircle size={15} />
                  <span>{uploadError}</span>
                </div>
              )}

              {uploadSuccess && (
                <div className={styles.successAlert}>
                  <CheckCircle2 size={15} />
                  <span>{uploadSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isUploading || !file}
                className={styles.ownerSubmitBtn}
              >
                {isUploading ? (
                  <>
                    <Loader2 size={16} className={styles.spinner} />
                    <span>Uploading to Cloud &amp; Database...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud size={16} />
                    <span>Upload &amp; Save Asset</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
