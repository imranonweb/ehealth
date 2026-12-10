import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, Calendar, Video, PhoneCall, Sparkles, HeartPulse,
  ShieldCheck, Star, MapPin, Clock, ArrowRight, ChevronLeft,
  ChevronRight, ChevronDown, Pill, FlaskConical, Building2, Stethoscope
} from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { TelemedicineHeroIllustration } from '../../components/illustrations/TelemedicineHeroIllustration';
import { AppointmentBookingModal } from '../../components/appointments/AppointmentBookingModal';
import {
  CURATED_DOCTORS,
  DOCTOR_SPECIALTIES,
  appointmentService,
} from '../../services/appointmentService';
import './Landing.css';

const HEALTH_TIPS = [
  {
    tag: 'Blood Pressure Care',
    title: 'Rest 5 minutes before checking blood pressure',
    tip: 'Sit upright with feet flat on the floor and arm supported at heart level so morning and evening readings stay consistent.',
  },
  {
    tag: 'Medication Safety',
    title: 'Keep a unified prescription timeline',
    tip: 'Share your Health ID across clinics so every doctor can inspect ongoing medicines and avoid duplicate prescriptions.',
  },
  {
    tag: 'Preventive Diagnostics',
    title: 'Compare lab trends over time, not single values',
    tip: 'Tracking fasting glucose and HbA1c quarterly alongside weight gives physicians clearer metabolic context.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Having all my father’s cardiology prescriptions, diagnostic PDFs, and discharge summaries in one timeline saved us hours during hospital emergencies.',
    author: 'Nafisa Karim',
    role: 'Patient Caregiver · Dhaka',
  },
  {
    quote:
      'Booking a follow-up video consultation and reviewing past blood test trends side-by-side without carrying paper folders makes care calmer and faster.',
    author: 'Tariqul Islam',
    role: 'Patient Portal Member',
  },
  {
    quote:
      'Consent-first patient search ensures clinical staff only access longitudinal histories after explicit patient approval.',
    author: 'Dr. Farhana Rahman',
    role: 'Cardiology Specialist',
  },
];

const FAQS = [
  {
    q: 'How do I book an online or telemedicine appointment?',
    a: 'Use the Quick Appointment card or pick a specialist below to choose a date, time slot, and Telemedicine Video or In-Person visit mode.',
  },
  {
    q: 'Who can view my medical records and lab reports?',
    a: 'Your records are protected by PostgreSQL Row-Level Security (RLS). Healthcare providers can only view your full history after you approve their consent request.',
  },
  {
    q: 'Does the AI Health Assistant give diagnoses?',
    a: 'No. It provides plain-language educational explanations of medical terms, dosing schedules, and lab metrics in English or Bangla, while advising physician verification.',
  },
  {
    q: 'How does the Universal Patient Health ID work?',
    a: 'Every registered or walk-in patient receives a unique Health ID (such as P-9824F1A2) so clinics, hospitals, and labs sync care into one continuous timeline.',
  },
];

const SERVICES_BENTO = [
  {
    title: 'Telemedicine Video Care',
    desc: 'Pre-call camera check and direct consultation room links for remote follow-ups from anywhere.',
    icon: Video,
    bg: 'var(--color-teal-bg)',
    color: 'var(--color-teal)',
  },
  {
    title: 'Digital Prescriptions',
    desc: 'Structured medication rows, dosage schedules, and attached prescription scans preserved safely.',
    icon: Pill,
    bg: 'var(--color-blue-bg)',
    color: 'var(--color-blue)',
  },
  {
    title: 'Diagnostic Lab Reports',
    desc: 'Structured lab parameters paired with encrypted PDF report downloads from diagnostic centers.',
    icon: FlaskConical,
    bg: 'var(--color-purple-bg)',
    color: 'var(--color-purple)',
  },
  {
    title: 'Hospital Admissions & Discharge',
    desc: 'Track admission wards, attending physicians, discharge dates, and follow-up treatment plans.',
    icon: Building2,
    bg: 'var(--color-success-bg)',
    color: 'var(--color-success)',
  },
  {
    title: 'AI Clinical Translator',
    desc: 'Plain-language English and Bangla summaries for unfamiliar clinical terminology and prescriptions.',
    icon: Sparkles,
    bg: 'var(--accent-subtle)',
    color: 'var(--accent)',
  },
  {
    title: 'Patient Consent & Vitals',
    desc: 'Daily blood pressure, heart rate, glucose, and weight logs alongside granular provider access control.',
    icon: HeartPulse,
    bg: 'var(--color-warning-bg)',
    color: 'var(--color-warning)',
  },
];

export function Landing() {
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');

  // Quick booking widget state
  const [quickSpecialty, setQuickSpecialty] = useState('Cardiology');
  const [quickMode, setQuickMode] = useState('telemedicine');
  const [quickDate, setQuickDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });

  // Booking modal state
  const [bookingModal, setBookingModal] = useState({
    isOpen: false,
    doctor: null,
    specialty: '',
    mode: 'telemedicine',
    date: '',
  });

  // Doctor spotlight filter state
  const [docSearch, setDocSearch] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('All');
  const [docMode, setDocMode] = useState('all');
  const [doctors, setDoctors] = useState(CURATED_DOCTORS);

  // Interactive tips, testimonial carousel & FAQ accordion
  const [tipIndex, setTipIndex] = useState(0);
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    appointmentService
      .listDoctors({ query: docSearch, specialty: docSpecialty, mode: docMode })
      .then((list) => {
        if (active) setDoctors(list);
      });
    return () => {
      active = false;
    };
  }, [docSearch, docSpecialty, docMode]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    if (heroQuery.trim()) {
      navigate(`/doctors?q=${encodeURIComponent(heroQuery.trim())}`);
    } else {
      navigate('/doctors');
    }
  };

  const openQuickBooking = (e) => {
    e.preventDefault();
    setBookingModal({
      isOpen: true,
      doctor: null,
      specialty: quickSpecialty,
      mode: quickMode,
      date: quickDate,
    });
  };

  const openDoctorBooking = (doctor) => {
    setBookingModal({
      isOpen: true,
      doctor,
      specialty: doctor.specialty,
      mode: doctor.telemedicineSupported ? 'telemedicine' : 'in_person',
      date: quickDate,
    });
  };

  const currentTip = HEALTH_TIPS[tipIndex];
  const currentTestimonial = TESTIMONIALS[testimonialIndex];

  return (
    <div className="landing-page">
      <PublicNavbar />

      <main style={{ flex: 1 }}>
        {/* ── 1. Bento Grid Hero ───────────────────────────────────────────── */}
        <section className="bento-section" style={{ paddingTop: 28 }}>
          <div className="container">
            <div className="hero-bento-grid">
              {/* Large Hero Card */}
              <div className="bento-hero-main">
                <div className="hero-main-split">
                  <div>
                    <div className="hero-pill">
                      <ShieldCheck size={14} />
                      <span>Consent-First Healthcare Platform</span>
                    </div>
                    <h1 className="hero-headline">
                      Trusted Care, <span>Connected</span> Around Every Patient.
                    </h1>
                    <p className="hero-copy">
                      Search verified specialists, schedule telemedicine or clinic visits, track daily vitals, and keep every prescription and lab report in one calm, patient-owned vault.
                    </p>

                    <form className="hero-search-bar" onSubmit={handleHeroSearch} role="search">
                      <div className="hero-search-input-wrap">
                        <Search size={18} color="var(--text-muted)" aria-hidden="true" />
                        <input
                          type="search"
                          placeholder="Search doctor, specialty, or hospital..."
                          aria-label="Search doctor, specialty, or hospital"
                          value={heroQuery}
                          onChange={(e) => setHeroQuery(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="btn btn-primary btn-md">
                        Find Doctors
                      </button>
                    </form>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <TelemedicineHeroIllustration />
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <Link to="/register" className="btn btn-primary btn-md">
                    Open Patient Vault <ArrowRight size={15} />
                  </Link>
                  <Link to="/doctors" className="btn btn-secondary btn-md">
                    Browse Specialists
                  </Link>
                  <span className="caption" style={{ marginLeft: 'auto' }}>
                    English &amp; বাংলা supported
                  </span>
                </div>
              </div>

              {/* Glass Appointment Booking Widget Card */}
              <form className="bento-booking-card" onSubmit={openQuickBooking}>
                <div>
                  <span className="section-eyebrow" style={{ marginBottom: 6 }}>
                    <Calendar size={14} /> Quick Booking
                  </span>
                  <h2 className="h2" style={{ marginBottom: 4 }}>Schedule a Consultation</h2>
                  <p className="body-sm text-muted">
                    Choose in-person care or encrypted telemedicine video in seconds.
                  </p>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="hero-specialty">Department / Specialty</label>
                  <select
                    id="hero-specialty"
                    className="select"
                    value={quickSpecialty}
                    onChange={(e) => setQuickSpecialty(e.target.value)}
                  >
                    {DOCTOR_SPECIALTIES.filter((s) => s !== 'All').map((spec) => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <span className="field-label">Consultation Mode</span>
                  <div className="grid-2" style={{ gap: 8 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${quickMode === 'telemedicine' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setQuickMode('telemedicine')}
                    >
                      <Video size={14} /> Telemedicine
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${quickMode === 'in_person' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setQuickMode('in_person')}
                    >
                      <Building2 size={14} /> In-Person
                    </button>
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="hero-date">Preferred Date</label>
                  <input
                    id="hero-date"
                    type="date"
                    className="input"
                    min={new Date().toISOString().split('T')[0]}
                    value={quickDate}
                    onChange={(e) => setQuickDate(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-lg w-full">
                  Book Appointment <ArrowRight size={16} />
                </button>
              </form>

              {/* Emergency Contact Bento Card */}
              <div className="bento-mini-card emergency bento-third">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="badge badge-danger">
                    <PhoneCall size={12} /> 24/7 Emergency Support
                  </span>
                  <span className="caption">Urgent Triage</span>
                </div>
                <div>
                  <h3 className="h3" style={{ marginBottom: 4 }}>Immediate Medical Help</h3>
                  <p className="body-sm text-muted">
                    Keep your blood group, known allergies, and emergency Health ID ready for hospital admissions.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a href="tel:999" className="btn btn-danger btn-sm">
                    <PhoneCall size={14} /> Call Emergency 999
                  </a>
                  <Link to="/contact" className="btn btn-secondary btn-sm">
                    Hospital Desk
                  </Link>
                </div>
              </div>

              {/* Telemedicine & AI Assistant Bento Card */}
              <div className="bento-mini-card telemedicine bento-third">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="badge badge-primary">
                    <Sparkles size={12} /> Telemedicine + AI
                  </span>
                  <span className="caption">EN / বাং</span>
                </div>
                <div>
                  <h3 className="h3" style={{ marginBottom: 4 }}>Understand Your Care Clearly</h3>
                  <p className="body-sm text-muted">
                    Translate complex clinical abbreviations, prescriptions, and lab findings in plain English or Bengali.
                  </p>
                </div>
                <Link to="/login" className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }}>
                  Open AI Assistant <ArrowRight size={14} />
                </Link>
              </div>

              {/* Health Tips Bento Card */}
              <div className="bento-mini-card tips bento-third">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="badge badge-info">{currentTip.tag}</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 8px', minHeight: 28 }}
                      aria-label="Previous health tip"
                      onClick={() => setTipIndex((i) => (i - 1 + HEALTH_TIPS.length) % HEALTH_TIPS.length)}
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 8px', minHeight: 28 }}
                      aria-label="Next health tip"
                      onClick={() => setTipIndex((i) => (i + 1) % HEALTH_TIPS.length)}
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
                <div>
                  <h3 className="h3" style={{ marginBottom: 4 }}>{currentTip.title}</h3>
                  <p className="body-sm text-muted">{currentTip.tip}</p>
                </div>
                <span className="caption">Preventive tip {tipIndex + 1} of {HEALTH_TIPS.length}</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. Health Statistics Section ─────────────────────────────────── */}
        <section className="bento-section" style={{ paddingTop: 12 }}>
          <div className="container">
            <div className="stats-bento-grid">
              <div className="stat-glass-card">
                <span className="caption">Clinical Continuity</span>
                <div className="stat-glass-value">12+ Years</div>
                <span className="body-sm text-muted">Combined specialist care workflows &amp; longitudinal architecture</span>
              </div>
              <div className="stat-glass-card">
                <span className="caption">Verified Specialists</span>
                <div className="stat-glass-value">6+ Depts</div>
                <span className="body-sm text-muted">Cardiology, Medicine, Pediatrics, Gynecology, Dermatology &amp; Neurology</span>
              </div>
              <div className="stat-glass-card">
                <span className="caption">Telemedicine &amp; Vault</span>
                <div className="stat-glass-value">24/7 Access</div>
                <span className="body-sm text-muted">Encrypted signed-URL prescriptions, lab PDFs, and virtual video rooms</span>
              </div>
              <div className="stat-glass-card">
                <span className="caption">Unified Care Network</span>
                <div className="stat-glass-value">4 Portals</div>
                <span className="body-sm text-muted">Synchronizing Patients, Doctors, Diagnostic Labs &amp; Hospitals</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 3. Doctor Search with Filters & Spotlight Cards ──────────────── */}
        <section id="doctors" className="bento-section">
          <div className="container">
            <div className="bento-section-header split">
              <div>
                <span className="section-eyebrow">
                  <Stethoscope size={14} /> Specialist Directory
                </span>
                <h2 className="section-display-title">Find &amp; Book Trusted Doctors</h2>
              </div>
              <Link to="/doctors" className="btn btn-secondary btn-sm">
                Full Doctor Directory <ArrowRight size={14} />
              </Link>
            </div>

            {/* Search + Filters */}
            <div className="doctor-filter-toolbar">
              <div className="doctor-filter-toolbar-top">
                <div style={{ position: 'relative', flex: 1 }}>
                  <Search size={16} className="input-icon" />
                  <input
                    type="search"
                    className="input has-icon"
                    placeholder="Filter specialists by name, hospital, or department..."
                    aria-label="Filter specialists"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  {[
                    { id: 'all', label: 'All Modes' },
                    { id: 'telemedicine', label: 'Telemedicine' },
                    { id: 'in_person', label: 'In-Person' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`filter-pill-btn ${docMode === m.id ? 'active' : ''}`}
                      onClick={() => setDocMode(m.id)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-pills-row" role="group" aria-label="Filter by medical specialty">
                {DOCTOR_SPECIALTIES.map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    className={`filter-pill-btn ${docSpecialty === spec ? 'active' : ''}`}
                    onClick={() => setDocSpecialty(spec)}
                  >
                    {spec}
                  </button>
                ))}
              </div>
            </div>

            {/* Doctor Spotlight Cards */}
            <div className="doctors-spotlight-grid">
              {doctors.map((doc) => (
                <article key={doc.id} className="doctor-spotlight-card">
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    <div className={`doctor-avatar-lg ${doc.tone || 'teal'}`} aria-hidden="true">
                      {doc.initials}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <span className="badge badge-primary">{doc.specialty}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-warning)' }}>
                          <Star size={14} fill="currentColor" aria-hidden="true" /> {doc.rating}
                        </span>
                      </div>
                      <h3 className="h3" style={{ marginTop: 6, marginBottom: 2 }}>{doc.name}</h3>
                      <p className="caption">{doc.qualification}</p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={14} color="var(--accent)" aria-hidden="true" />
                      <span>{doc.facility} · {doc.experienceYears} yrs exp.</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} color="var(--accent)" aria-hidden="true" />
                      <span>Next slot: <strong>{doc.nextAvailable}</strong></span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', marginTop: 'auto' }}>
                    <div>
                      <div className="caption">Consultation Fee</div>
                      <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>৳{doc.feeBdt}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openDoctorBooking(doc)}
                    >
                      Book Appointment
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── 4. Services & Departments Bento Grid ─────────────────────────── */}
        <section className="bento-section">
          <div className="container">
            <div className="bento-section-header">
              <span className="section-eyebrow">Connected Care Modules</span>
              <h2 className="section-display-title">One Medical Record. Every Department.</h2>
              <p className="section-lead">
                Designed around calm clarity for patients and structured provenance for physicians, diagnostic labs, and hospital teams.
              </p>
            </div>

            <div className="services-bento-grid">
              {SERVICES_BENTO.map((svc) => {
                const Icon = svc.icon;
                return (
                  <div key={svc.title} className="bento-card">
                    <div className="service-tile-icon" style={{ background: svc.bg, color: svc.color }}>
                      <Icon size={22} aria-hidden="true" />
                    </div>
                    <h3 className="h3" style={{ marginBottom: 6 }}>{svc.title}</h3>
                    <p className="body-sm text-muted">{svc.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── 5 & 6. Testimonials Carousel + FAQ Accordion ─────────────────── */}
        <section className="bento-section">
          <div className="container">
            <div className="trust-faq-split">
              {/* Testimonials Carousel */}
              <div className="testimonial-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="section-eyebrow">Patient &amp; Clinician Voices</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      aria-label="Previous testimonial"
                      onClick={() => setTestimonialIndex((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      aria-label="Next testimonial"
                      onClick={() => setTestimonialIndex((i) => (i + 1) % TESTIMONIALS.length)}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>

                <blockquote style={{ fontSize: '1.0625rem', lineHeight: 1.65, color: 'var(--text-primary)', fontWeight: 500, margin: 0 }}>
                  &ldquo;{currentTestimonial.quote}&rdquo;
                </blockquote>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>{currentTestimonial.author}</div>
                    <div className="caption">{currentTestimonial.role}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {TESTIMONIALS.map((t, idx) => (
                      <button
                        key={t.author}
                        type="button"
                        aria-label={`Show testimonial ${idx + 1}`}
                        onClick={() => setTestimonialIndex(idx)}
                        style={{
                          width: idx === testimonialIndex ? 20 : 8,
                          height: 8,
                          borderRadius: 'var(--radius-full)',
                          border: 'none',
                          cursor: 'pointer',
                          background: idx === testimonialIndex ? 'var(--accent)' : 'var(--border-strong)',
                          transition: 'all var(--transition-fast)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* FAQ Accordion */}
              <div>
                <div style={{ marginBottom: 14 }}>
                  <span className="section-eyebrow">Common Questions</span>
                  <h2 className="h2" style={{ marginTop: 4 }}>Frequently Asked Questions</h2>
                </div>
                <div className="faq-list">
                  {FAQS.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={item.q} className="faq-item">
                        <button
                          type="button"
                          className="faq-trigger"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        >
                          <span>{item.q}</span>
                          <ChevronDown
                            size={18}
                            style={{
                              flexShrink: 0,
                              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                              transition: 'transform var(--transition-fast)',
                            }}
                          />
                        </button>
                        {isOpen && <div className="faq-answer">{item.a}</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── 7. Sticky Consultation CTA ─────────────────────────────────────── */}
      <div className="sticky-mobile-cta" role="region" aria-label="Quick appointment action">
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
            Need a specialist?
          </div>
          <div className="caption">Telemedicine or in-clinic slots</div>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() =>
            setBookingModal({
              isOpen: true,
              doctor: null,
              specialty: quickSpecialty,
              mode: quickMode,
              date: quickDate,
            })
          }
        >
          <Calendar size={14} /> Book Consultation
        </button>
      </div>

      {/* ── 8. Preserved Single-Line Footer ────────────────────────────────── */}
      <PublicFooter />

      <AppointmentBookingModal
        isOpen={bookingModal.isOpen}
        onClose={() => setBookingModal((prev) => ({ ...prev, isOpen: false }))}
        initialDoctor={bookingModal.doctor}
        initialSpecialty={bookingModal.specialty}
        initialMode={bookingModal.mode}
        initialDate={bookingModal.date}
      />
    </div>
  );
}
