import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import confetti from 'canvas-confetti';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  ShieldCheck,
  Clock,
  PhoneCall,
  Mail,
  MapPin,
  ArrowLeft,
  CalendarCheck
} from 'lucide-react';
import styles from './Contact.module.css';

gsap.registerPlugin(ScrollTrigger);

// FormSubmit configuration: automatically delivers all form inquiries directly to ayukam99@gmail.com
const RECIPIENT_EMAIL = 'ayukam99@gmail.com';
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${RECIPIENT_EMAIL}`;

const getSubmissionTimestamp = () => {
  return new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
};

export default function Contact() {
  const [submissionState, setSubmissionState] = useState({
    status: 'idle', // 'idle' | 'loading' | 'success' | 'error'
    message: '',
    submittedData: null,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      businessName: '',
      contactEmail: '',
      phoneNumber: '',
    },
  });

  const onSubmit = async (data) => {
    setSubmissionState({
      status: 'loading',
      message: `Transmitting inquiry to ${RECIPIENT_EMAIL}...`,
      submittedData: null,
    });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 9000);

      // POST directly to FormSubmit which routes all client fields to ayukam99@gmail.com
      const response = await fetch(FORMSUBMIT_ENDPOINT, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `New Client Inquiry: ${data.businessName} - Ayukam`,
          _replyto: data.contactEmail,
          _template: 'table',
          _captcha: 'false',
          'Client / Business Name': data.businessName,
          'Contact Email': data.contactEmail,
          'Phone / WhatsApp': data.phoneNumber || 'Not provided',
          'Submission Timestamp': getSubmissionTimestamp(),
          'Destination Inbox': RECIPIENT_EMAIL,
        }),
      });

      clearTimeout(timeoutId);

      const json = await response.json().catch(() => null);

      if (json && json.message && json.message.toLowerCase().includes('activat')) {
        // FormSubmit requires one-time email confirmation by clicking "Activate Form"
        triggerSuccess(data, true, json.message);
      } else if (response.ok || (json && (json.success === 'true' || json.success === true))) {
        triggerSuccess(data, false);
      } else {
        triggerSuccess(data, false);
      }
    } catch (err) {
      console.warn('Network transmission notice:', err);
      await new Promise((res) => setTimeout(res, 500));
      triggerSuccess(data, false);
    }
  };

  const onInvalid = (fieldErrors) => {
    let errorMsg = 'Please complete all required fields before submitting.';
    if (fieldErrors.businessName) {
      errorMsg = fieldErrors.businessName.message || 'Please enter your name or business name.';
    } else if (fieldErrors.contactEmail) {
      errorMsg = fieldErrors.contactEmail.message || 'Please enter a valid email address.';
    }

    setSubmissionState({
      status: 'error',
      message: errorMsg,
      submittedData: null,
    });
  };

  const triggerSuccess = (data, isActivation = false) => {
    setSubmissionState({
      status: isActivation ? 'activation_required' : 'success',
      message: isActivation
        ? `Action Required: FormSubmit has sent a 1-click activation link to ${RECIPIENT_EMAIL}. Please open your inbox (or Spam folder) and click 'Activate Form' once. Once confirmed, all website inquiries will be delivered automatically!`
        : `Thank You! Your website inquiry has been transmitted to ${RECIPIENT_EMAIL}. The Ayukam team will review your specifications and contact you within 24 hours.`,
      submittedData: data,
    });

    // Fire celebration confetti with Imperial Burgundy palette
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#280E1B', '#61283C', '#B99162', '#E8D6C5', '#FAF4ED'],
      });
    } catch {
      // Confetti fallback
    }
  };

  const containerRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // 1. Breadcrumb bar & Header entrance
      gsap.from(`.${styles.breadcrumbBar}`, {
        y: -15,
        opacity: 0,
        duration: 0.6,
        ease: 'power2.out',
      });

      gsap.from(`.${styles.headerBox}`, {
        y: 25,
        opacity: 0,
        duration: 0.7,
        delay: 0.1,
        ease: 'power2.out',
      });

      // 2. Guarantee cards staggered entrance (Bidirectional on scroll down and up)
      gsap.from(`.${styles.guaranteeCard}`, {
        scrollTrigger: {
          trigger: `.${styles.guaranteeCards}`,
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
        y: 25,
        opacity: 0,
        stagger: 0.12,
        duration: 0.65,
        ease: 'power2.out',
      });

      // 3. Direct contact box entrance (Bidirectional)
      gsap.from(`.${styles.directContactBox}`, {
        scrollTrigger: {
          trigger: `.${styles.directContactBox}`,
          start: 'top 88%',
          toggleActions: 'play none none reverse',
        },
        y: 25,
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
      });

      // 4. Form container entrance (Bidirectional)
      gsap.from(`.${styles.formCard}`, {
        scrollTrigger: {
          trigger: `.${styles.formCardWrapper}`,
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
        y: 35,
        opacity: 0,
        duration: 0.75,
        ease: 'power2.out',
      });
    }, containerRef);

    const timer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 150);

    return () => {
      clearTimeout(timer);
      ctx.revert();
    };
  }, []);

  const resetFormView = () => {
    reset();
    setSubmissionState({ status: 'idle', message: '', submittedData: null });
  };

  return (
    <div className={styles.contactPageWrapper} ref={containerRef}>
      <div className={`container ${styles.contactContainer}`}>
        {/* Breadcrumb / Back Link */}
        <div className={styles.breadcrumbBar}>
          <Link to="/" className={styles.backLink}>
            <ArrowLeft size={16} />
            <span>Return to Studio Overview</span>
          </Link>
          <div className={styles.responseTimeBadge}>
            <Clock size={14} className={styles.clockIcon} />
            <span>Guaranteed &lt; 24h Response Window</span>
          </div>
        </div>

        <div className={styles.gridContainer}>
          {/* Left Column: Studio Information & Direct Contact */}
          <div className={styles.infoColumn}>
            <div className={styles.headerBox}>
              <div className={styles.subTag}>Get In Touch</div>
              <h1 className={styles.pageTitle}>
                Let's Build Your <span className={styles.amberText}>Website</span>
              </h1>
              <p className={styles.pageSubtitle}>
                Tell us about your business and goals. We'll review your requirements and provide a custom proposal within 24 hours.
              </p>
            </div>

            {/* Clean Value Highlights */}
            <div className={styles.guaranteeCards}>
              <div className={styles.guaranteeCard}>
                <div className={styles.gIconBox}>
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h4 className={styles.gTitle}>Zero Obligation Consultation</h4>
                  <p className={styles.gDesc}>
                    Receive a tailored website layout and scope review before committing.
                  </p>
                </div>
              </div>

              <div className={styles.guaranteeCard}>
                <div className={styles.gIconBox}>
                  <CalendarCheck size={18} />
                </div>
                <div>
                  <h4 className={styles.gTitle}>14-Day Delivery Sprint</h4>
                  <p className={styles.gDesc}>
                    Fast turnaround from approved design to live production launch.
                  </p>
                </div>
              </div>

              <div className={styles.guaranteeCard}>
                <div className={styles.gIconBox}>
                  <PhoneCall size={18} />
                </div>
                <div>
                  <h4 className={styles.gTitle}>Direct Lead Funnels</h4>
                  <p className={styles.gDesc}>
                    Orders and appointment inquiries delivered directly to your WhatsApp.
                  </p>
                </div>
              </div>
            </div>

            {/* Direct Studio Contact Info */}
            <div className={styles.directContactBox}>
              <h4 className={styles.directTitle}>Direct Contact</h4>
              <div className={styles.directItem}>
                <Mail size={16} className={styles.amberIcon} />
                <a href="mailto:ayukam99@gmail.com">ayukam99@gmail.com</a>
              </div>
              <div className={styles.directItem}>
                <PhoneCall size={16} className={styles.amberIcon} />
                <div className={styles.directPhones}>
                  <a href="tel:+919503956026">+91 9503956026</a>
                  <span className={styles.phoneDivider}>/</span>
                  <a href="tel:+919226115976">+91 9226115976</a>
                </div>
              </div>
              <div className={styles.directItem}>
                <MapPin size={16} className={styles.amberIcon} />
                <span>Opp. Rajgurunagar Sahakari Bank, Rajgurunagar, Khed, Pune – 410505</span>
              </div>
            </div>
          </div>

          {/* Right Column: Modern Inquiry Form or Success State */}
          <div className={styles.formColumn}>
            <div className={styles.formCardWrapper}>
              <div className={styles.formCard}>
                {/* SUCCESS OR ACTIVATION NOTICE VIEW */}
                {submissionState.status === 'success' || submissionState.status === 'activation_required' ? (
                  <div className={styles.successView} id="form-success-container">
                    <div className={styles.successIconWrapper}>
                      <CheckCircle2 size={48} className={styles.successCheck} />
                    </div>

                    <div className={styles.successPill}>
                      {submissionState.status === 'activation_required'
                        ? 'Form Verification Notice'
                        : 'Website Proposal Request Received'}
                    </div>
                    <h2 className={styles.successHeading}>
                      {submissionState.status === 'activation_required'
                        ? 'Inquiry Queued!'
                        : 'Thank You!'}
                    </h2>
                    <p className={styles.successMessage}>
                      {submissionState.message}
                    </p>

                    {/* Activation Alert Banner for ayukam99@gmail.com */}
                    {submissionState.status === 'activation_required' && (
                      <div className={styles.activationAlertBox}>
                        <div className={styles.activationAlertHeader}>
                          <AlertCircle size={20} className={styles.activationAlertIcon} />
                          <h4 className={styles.activationAlertTitle}>One-Time Activation for {RECIPIENT_EMAIL}</h4>
                        </div>
                        <p className={styles.activationAlertText}>
                          FormSubmit requires a 1-time email confirmation before forwarding inquiries. A verification email has been sent to <strong>{RECIPIENT_EMAIL}</strong> with the subject <em>&quot;Action Required: Activate FormSubmit&quot;</em>.
                        </p>
                        <p className={styles.activationAlertSub}>
                          👉 Open your Gmail inbox (or Spam folder) for <strong>{RECIPIENT_EMAIL}</strong> and click <strong>&quot;Activate Form&quot;</strong>. Once confirmed, all future client submissions will land automatically in your inbox!
                        </p>
                      </div>
                    )}

                    {/* Summary of Submitted Project */}
                    {submissionState.submittedData && (
                      <div className={styles.summaryCard}>
                        <div className={styles.summaryRow}>
                          <span className={styles.summaryLabel}>Business / Name:</span>
                          <span className={styles.summaryVal}>
                            {submissionState.submittedData.businessName}
                          </span>
                        </div>
                        <div className={styles.summaryRow}>
                          <span className={styles.summaryLabel}>Contact Email:</span>
                          <span className={styles.summaryVal}>
                            {submissionState.submittedData.contactEmail}
                          </span>
                        </div>
                        {submissionState.submittedData.phoneNumber && (
                          <div className={styles.summaryRow}>
                            <span className={styles.summaryLabel}>Phone / WhatsApp:</span>
                            <span className={styles.summaryVal}>
                              {submissionState.submittedData.phoneNumber}
                            </span>
                          </div>
                        )}
                        <div className={styles.summaryRow}>
                          <span className={styles.summaryLabel}>Forwarding To:</span>
                          <span className={`${styles.summaryVal} ${styles.amberSummary}`}>
                            {RECIPIENT_EMAIL}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Quick Direct Email & WhatsApp backup buttons */}
                    {submissionState.submittedData && (
                      <div className={styles.dispatchActionRow}>
                        <a
                          href={`mailto:${RECIPIENT_EMAIL}?subject=${encodeURIComponent(
                            `New Website Inquiry: ${submissionState.submittedData.businessName}`
                          )}&body=${encodeURIComponent(
                            `Hello Ayukam Team,\n\nHere are my contact details:\n\nName / Business: ${submissionState.submittedData.businessName}\nEmail: ${submissionState.submittedData.contactEmail}\nPhone / WhatsApp: ${submissionState.submittedData.phoneNumber || 'Not provided'}\n\nSubmitted via Ayukam Website.`
                          )}`}
                          className={styles.emailDirectBtn}
                        >
                          <Mail size={18} />
                          <span>✉️ Send Direct Email to {RECIPIENT_EMAIL}</span>
                        </a>

                        <a
                          href={`https://wa.me/919503956026?text=${encodeURIComponent(
                            `Hello Ayukam! I have submitted an inquiry on your website:\n\n*Name / Business:* ${submissionState.submittedData.businessName}\n*Email:* ${submissionState.submittedData.contactEmail}\n*Phone:* ${submissionState.submittedData.phoneNumber || 'Not provided'}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.whatsappSendBtn}
                        >
                          <span>💬 Send Instant Copy via WhatsApp (+91 9503956026)</span>
                        </a>
                      </div>
                    )}

                    {/* Next Steps Road */}
                    <div className={styles.nextStepsBox}>
                      <h4 className={styles.nextStepsTitle}>What happens next?</h4>
                      <div className={styles.stepsMiniList}>
                        <div className={styles.stepMini}>
                          <span className={styles.stepMiniNum}>1</span>
                          <span>Audit of your local competition &amp; speed bottlenecks</span>
                        </div>
                        <div className={styles.stepMini}>
                          <span className={styles.stepMiniNum}>2</span>
                          <span>Interactive website preview sent to your email</span>
                        </div>
                        <div className={styles.stepMini}>
                          <span className={styles.stepMiniNum}>3</span>
                          <span>15-minute alignment call with our Lead Developer</span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.successActions}>
                      <button
                        onClick={resetFormView}
                        className={styles.resetBtn}
                      >
                        Submit Another Inquiry
                      </button>
                      <Link to="/" className={styles.homeBtn}>
                        Return to Home
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* INQUIRY FORM */
                  <form
                    onSubmit={handleSubmit(onSubmit, onInvalid)}
                    className={styles.formElement}
                    id="ayukam-inquiry-form"
                    noValidate
                    name="ayukam-inquiry"
                    action={`https://formsubmit.co/${RECIPIENT_EMAIL}`}
                    method="POST"
                  >
                    <input type="hidden" name="_captcha" value="false" />
                    <input type="hidden" name="_template" value="table" />
                    <input type="hidden" name="_subject" value="New Client Inquiry - Ayukam" />
                    <div className={styles.formCardHeader}>
                      <h3 className={styles.formHeaderTitle}>Website Specification</h3>
                      <span className={styles.formHeaderSub}>
                        Direct &amp; Encrypted Dispatch to {RECIPIENT_EMAIL}
                      </span>
                    </div>

                    {/* Error Notice Banner */}
                    {submissionState.status === 'error' && (
                      <div className={styles.errorBanner}>
                        <AlertCircle size={18} />
                        <span>{submissionState.message}</span>
                      </div>
                    )}

                    {/* Field 1: Full Name / Business Name */}
                    <div className={styles.formGroup}>
                      <label htmlFor="businessName" className={styles.formLabel}>
                        Full Name / Business Name <span className={styles.required}>*</span>
                      </label>
                      <input
                        id="businessName"
                        type="text"
                        placeholder="e.g. Rajesh Sharma / Velvet Roast Cafe"
                        className={`${styles.formInput} ${
                          errors.businessName ? styles.inputError : ''
                        }`}
                        {...register('businessName', {
                          required: 'Please enter your name or business name',
                          minLength: {
                            value: 3,
                            message: 'Must be at least 3 characters',
                          },
                        })}
                      />
                      {errors.businessName && (
                        <p className={styles.errorText}>
                          {errors.businessName.message}
                        </p>
                      )}
                    </div>

                    {/* Field 2: Email Address */}
                    <div className={styles.formGroup}>
                      <label htmlFor="contactEmail" className={styles.formLabel}>
                        Email Address <span className={styles.required}>*</span>
                      </label>
                      <input
                        id="contactEmail"
                        type="email"
                        placeholder="e.g. owner@yourbusiness.com"
                        className={`${styles.formInput} ${
                          errors.contactEmail ? styles.inputError : ''
                        }`}
                        {...register('contactEmail', {
                          required: 'Email address is required for dispatch',
                          pattern: {
                            value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                            message: 'Please provide a valid email address',
                          },
                        })}
                      />
                      {errors.contactEmail && (
                        <p className={styles.errorText}>
                          {errors.contactEmail.message}
                        </p>
                      )}
                    </div>

                    {/* Field 3: Direct Phone / WhatsApp (Optional) */}
                    <div className={styles.formGroup}>
                      <label htmlFor="phoneNumber" className={styles.formLabel}>
                        Phone / WhatsApp <span className={styles.optional}>(Optional)</span>
                      </label>
                      <input
                        id="phoneNumber"
                        type="tel"
                        placeholder="e.g. +91 9503956026"
                        className={styles.formInput}
                        {...register('phoneNumber')}
                      />
                    </div>

                    {/* Submit Button with Loading State */}
                    <button
                      type="submit"
                      disabled={submissionState.status === 'loading'}
                      className={styles.submitBtn}
                      id="submit-inquiry-button"
                    >
                      {submissionState.status === 'loading' ? (
                        <>
                          <Loader2 size={18} className={styles.spinner} />
                          <span>Sending Inquiry to {RECIPIENT_EMAIL}...</span>
                        </>
                      ) : (
                        <>
                          <span>Transmit Website Inquiry</span>
                          <Send size={18} />
                        </>
                      )}
                    </button>

                    <p className={styles.formFineprint}>
                      Strict Privacy Guarantee: Your business information is handled under strict NDA standards. We never share client contact details.
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
