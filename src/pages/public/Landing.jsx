import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, Calendar, Video, PhoneCall, Sparkles, HeartPulse,
  ShieldCheck, Star, MapPin, Clock, ArrowRight, ChevronLeft,
  ChevronRight, Pill, FlaskConical, Building2, Stethoscope
} from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { TelemedicineHeroIllustration } from '../../components/illustrations/TelemedicineHeroIllustration';
import { AppointmentBookingModal } from '../../components/appointments/AppointmentBookingModal';
import { SlidingCarousel } from '../../components/ui/SlidingCarousel';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '../../components/ui/shadcn/Accordion';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/shadcn/Tabs';
import { Badge } from '../../components/ui/shadcn/Badge';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  CURATED_DOCTORS,
  DOCTOR_SPECIALTIES,
  appointmentService,
} from '../../services/appointmentService';
import './Landing.css';

export function Landing() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [heroQuery, setHeroQuery] = useState('');

  const [quickSpecialty, setQuickSpecialty] = useState('Cardiology');
  const [quickMode, setQuickMode] = useState('telemedicine');
  const [quickDate, setQuickDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });

  const [bookingModal, setBookingModal] = useState({
    isOpen: false,
    doctor: null,
    specialty: '',
    mode: 'telemedicine',
    date: '',
  });

  const [docSearch, setDocSearch] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('All');
  const [docMode, setDocMode] = useState('all');
  const [doctors, setDoctors] = useState(CURATED_DOCTORS);
  const [tipIndex, setTipIndex] = useState(0);

  const healthTips = [
    { tag: t('landing.tip1Tag'), title: t('landing.tip1Title'), tip: t('landing.tip1Body') },
    { tag: t('landing.tip2Tag'), title: t('landing.tip2Title'), tip: t('landing.tip2Body') },
    { tag: t('landing.tip3Tag'), title: t('landing.tip3Title'), tip: t('landing.tip3Body') },
  ];

  const servicesList = [
    { title: t('services.s1Title'), desc: t('services.s1Desc'), icon: Video, bg: 'var(--color-teal-bg)', color: 'var(--color-teal)' },
    { title: t('services.s2Title'), desc: t('services.s2Desc'), icon: Pill, bg: 'var(--color-blue-bg)', color: 'var(--color-blue)' },
    { title: t('services.s3Title'), desc: t('services.s3Desc'), icon: FlaskConical, bg: 'var(--color-purple-bg)', color: 'var(--color-purple)' },
    { title: t('services.s4Title'), desc: t('services.s4Desc'), icon: Building2, bg: 'var(--color-success-bg)', color: 'var(--color-success)' },
    { title: t('services.s5Title'), desc: t('services.s5Desc'), icon: Sparkles, bg: 'var(--accent-subtle)', color: 'var(--accent)' },
    { title: t('services.s6Title'), desc: t('services.s6Desc'), icon: HeartPulse, bg: 'var(--color-warning-bg)', color: 'var(--color-warning)' },
  ];

  const testimonialsList = [
    { quote: t('testimonials.t1Quote'), author: t('testimonials.t1Author'), role: t('testimonials.t1Role') },
    { quote: t('testimonials.t2Quote'), author: t('testimonials.t2Author'), role: t('testimonials.t2Role') },
    { quote: t('testimonials.t3Quote'), author: t('testimonials.t3Author'), role: t('testimonials.t3Role') },
  ];

  const faqsList = [
    { id: 'faq-1', q: t('faq.q1'), a: t('faq.a1') },
    { id: 'faq-2', q: t('faq.q2'), a: t('faq.a2') },
    { id: 'faq-3', q: t('faq.q3'), a: t('faq.a3') },
    { id: 'faq-4', q: t('faq.q4'), a: t('faq.a4') },
  ];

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

  const currentTip = healthTips[tipIndex];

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
                      <span>{t('landing.heroPill')}</span>
                    </div>
                    <h1 className="hero-headline">
                      {t('landing.heroTitleStart')} <span>{t('landing.heroTitleHighlight')}</span> {t('landing.heroTitleEnd')}
                    </h1>
                    <p className="hero-copy">{t('landing.heroCopy')}</p>

                    <form className="hero-search-bar" onSubmit={handleHeroSearch} role="search">
                      <div className="hero-search-input-wrap">
                        <Search size={18} color="var(--text-muted)" aria-hidden="true" />
                        <input
                          type="search"
                          placeholder={t('landing.searchPlaceholder')}
                          aria-label={t('landing.searchPlaceholder')}
                          value={heroQuery}
                          onChange={(e) => setHeroQuery(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="btn btn-primary btn-md">
                        {t('landing.findDoctorsBtn')}
                      </button>
                    </form>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <TelemedicineHeroIllustration />
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <Link to="/register" className="btn btn-primary btn-md">
                    {t('landing.openVaultBtn')} <ArrowRight size={15} />
                  </Link>
                  <Link to="/doctors" className="btn btn-secondary btn-md">
                    {t('landing.browseSpecialistsBtn')}
                  </Link>
                  <span className="caption" style={{ marginLeft: 'auto' }}>
                    {t('landing.bilingualBadge')}
                  </span>
                </div>
              </div>

              {/* Glass Appointment Booking Widget Card */}
              <form className="bento-booking-card" onSubmit={openQuickBooking}>
                <div>
                  <span className="section-eyebrow" style={{ marginBottom: 6 }}>
                    <Calendar size={14} /> {t('landing.quickBookEyebrow')}
                  </span>
                  <h2 className="h2" style={{ marginBottom: 4 }}>{t('landing.quickBookTitle')}</h2>
                  <p className="body-sm text-muted">{t('landing.quickBookDesc')}</p>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="hero-specialty">{t('landing.deptLabel')}</label>
                  <select
                    id="hero-specialty"
                    className="select"
                    value={quickSpecialty}
                    onChange={(e) => setQuickSpecialty(e.target.value)}
                  >
                    {DOCTOR_SPECIALTIES.filter((s) => s !== 'All').map((spec) => (
                      <option key={spec} value={spec}>{t(`spec.${spec}`, spec)}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <span className="field-label">{t('landing.modeLabel')}</span>
                  <div className="grid-2" style={{ gap: 8 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${quickMode === 'telemedicine' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setQuickMode('telemedicine')}
                    >
                      <Video size={14} /> {t('common.telemedicine')}
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${quickMode === 'in_person' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setQuickMode('in_person')}
                    >
                      <Building2 size={14} /> {t('common.inPerson')}
                    </button>
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="hero-date">{t('landing.dateLabel')}</label>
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
                  {t('common.bookAppointment')} <ArrowRight size={16} />
                </button>
              </form>

              {/* Emergency Contact Bento Card */}
              <div className="bento-mini-card emergency bento-third">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Badge variant="coral">
                    <PhoneCall size={12} /> {t('landing.emergencyBadge')}
                  </Badge>
                  <span className="caption">{t('landing.emergencyTriage')}</span>
                </div>
                <div>
                  <h3 className="h3" style={{ marginBottom: 4 }}>{t('landing.emergencyTitle')}</h3>
                  <p className="body-sm text-muted">{t('landing.emergencyDesc')}</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a href="tel:999" className="btn btn-danger btn-sm">
                    <PhoneCall size={14} /> {t('landing.call999')}
                  </a>
                  <Link to="/contact" className="btn btn-secondary btn-sm">
                    {t('landing.hospitalDesk')}
                  </Link>
                </div>
              </div>

              {/* Telemedicine & AI Assistant Bento Card */}
              <div className="bento-mini-card telemedicine bento-third">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Badge variant="emerald">
                    <Sparkles size={12} /> {t('landing.teleAiBadge')}
                  </Badge>
                  <span className="caption">EN / বাং</span>
                </div>
                <div>
                  <h3 className="h3" style={{ marginBottom: 4 }}>{t('landing.teleAiTitle')}</h3>
                  <p className="body-sm text-muted">{t('landing.teleAiDesc')}</p>
                </div>
                <Link to="/login" className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }}>
                  {t('landing.openAiBtn')} <ArrowRight size={14} />
                </Link>
              </div>

              {/* Health Tips Bento Card */}
              <div className="bento-mini-card tips bento-third">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Badge variant="amber">{currentTip.tag}</Badge>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 8px', minHeight: 28 }}
                      aria-label="Previous health tip"
                      onClick={() => setTipIndex((i) => (i - 1 + healthTips.length) % healthTips.length)}
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 8px', minHeight: 28 }}
                      aria-label="Next health tip"
                      onClick={() => setTipIndex((i) => (i + 1) % healthTips.length)}
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
                <div>
                  <h3 className="h3" style={{ marginBottom: 4 }}>{currentTip.title}</h3>
                  <p className="body-sm text-muted">{currentTip.tip}</p>
                </div>
                <span className="caption">
                  {t('landing.tipsCounter')} {tipIndex + 1} {t('landing.tipsOf')} {healthTips.length}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. Health Statistics Section ─────────────────────────────────── */}
        <section className="bento-section" style={{ paddingTop: 12 }}>
          <div className="container">
            <div className="stats-bento-grid">
              <div className="stat-glass-card">
                <span className="caption">{t('stats.continuityLabel')}</span>
                <div className="stat-glass-value">{t('stats.continuityVal')}</div>
                <span className="body-sm text-muted">{t('stats.continuityDesc')}</span>
              </div>
              <div className="stat-glass-card">
                <span className="caption">{t('stats.specialistsLabel')}</span>
                <div className="stat-glass-value">{t('stats.specialistsVal')}</div>
                <span className="body-sm text-muted">{t('stats.specialistsDesc')}</span>
              </div>
              <div className="stat-glass-card">
                <span className="caption">{t('stats.vaultLabel')}</span>
                <div className="stat-glass-value">{t('stats.vaultVal')}</div>
                <span className="body-sm text-muted">{t('stats.vaultDesc')}</span>
              </div>
              <div className="stat-glass-card">
                <span className="caption">{t('stats.networkLabel')}</span>
                <div className="stat-glass-value">{t('stats.networkVal')}</div>
                <span className="body-sm text-muted">{t('stats.networkDesc')}</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 3. Doctor Search with Filters & Sliding Spotlight Cards ──────── */}
        <section id="doctors" className="bento-section">
          <div className="container">
            <SlidingCarousel
              eyebrow={
                <>
                  <Stethoscope size={14} /> {t('doctors.eyebrow')}
                </>
              }
              title={t('doctors.landingTitle')}
              ariaLabel="Specialist doctors sliding cards"
              action={
                <Link to="/doctors" className="btn btn-secondary btn-sm">
                  {t('doctors.fullDirectory')} <ArrowRight size={14} />
                </Link>
              }
            >
              {doctors.map((doc) => (
                <article key={doc.id} className="doctor-spotlight-card sliding-card">
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    <div className={`doctor-avatar-lg ${doc.tone || 'teal'}`} aria-hidden="true">
                      {doc.initials}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <Badge variant="emerald">{t(`spec.${doc.specialty}`, doc.specialty)}</Badge>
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
                      <span>{doc.facility} · {doc.experienceYears} {t('doctors.yrsExp')}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} color="var(--accent)" aria-hidden="true" />
                      <span>{t('doctors.nextSlot')}: <strong>{doc.nextAvailable}</strong></span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', marginTop: 'auto' }}>
                    <div>
                      <div className="caption">{t('doctors.feeLabel')}</div>
                      <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>৳{doc.feeBdt}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openDoctorBooking(doc)}
                    >
                      {t('common.bookAppointment')}
                    </button>
                  </div>
                </article>
              ))}
            </SlidingCarousel>

            {/* Search + Shadcn Tabs Filters Bar */}
            <div className="doctor-filter-toolbar" style={{ marginTop: 16, marginBottom: 0 }}>
              <div className="doctor-filter-toolbar-top">
                <div style={{ position: 'relative', flex: 1 }}>
                  <Search size={16} className="input-icon" />
                  <input
                    type="search"
                    className="input has-icon"
                    placeholder={t('doctors.filterPlaceholder')}
                    aria-label={t('doctors.filterPlaceholder')}
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                  />
                </div>
                <Tabs value={docMode} onValueChange={setDocMode}>
                  <TabsList>
                    <TabsTrigger value="all">{t('common.allModes')}</TabsTrigger>
                    <TabsTrigger value="telemedicine">{t('common.telemedicine')}</TabsTrigger>
                    <TabsTrigger value="in_person">{t('common.inPerson')}</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              <div className="filter-pills-row" role="group" aria-label={t('landing.deptLabel')}>
                {DOCTOR_SPECIALTIES.map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    className={`filter-pill-btn ${docSpecialty === spec ? 'active' : ''}`}
                    onClick={() => setDocSpecialty(spec)}
                  >
                    {t(`spec.${spec}`, spec)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. Services & Departments Sliding Cards ──────────────────────── */}
        <section className="bento-section">
          <div className="container">
            <SlidingCarousel
              eyebrow={t('services.eyebrow')}
              title={t('services.title')}
              subtitle={t('services.subtitle')}
              ariaLabel="Services and departments sliding cards"
            >
              {servicesList.map((svc) => {
                const Icon = svc.icon;
                return (
                  <div key={svc.title} className="m3-service-card sliding-card">
                    <div>
                      <div className="service-tile-icon" style={{ background: svc.bg, color: svc.color }}>
                        <Icon size={22} aria-hidden="true" />
                      </div>
                      <h3 className="h3" style={{ marginBottom: 6 }}>{svc.title}</h3>
                      <p className="body-sm text-muted">{svc.desc}</p>
                    </div>
                  </div>
                );
              })}
            </SlidingCarousel>
          </div>
        </section>

        {/* ── 5. Patient & Clinician Voices (Sliding Testimonials) ─────────── */}
        <section className="bento-section">
          <div className="container">
            <SlidingCarousel
              eyebrow={t('testimonials.eyebrow')}
              title={t('testimonials.title')}
              ariaLabel="Testimonials sliding cards"
            >
              {testimonialsList.map((item) => (
                <blockquote key={item.author} className="m3-testimonial-slide sliding-card" style={{ margin: 0 }}>
                  <p style={{ fontSize: '0.96875rem', lineHeight: 1.65, color: 'var(--text-primary)', fontWeight: 500, margin: 0 }}>
                    &ldquo;{item.quote}&rdquo;
                  </p>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--text-primary)' }}>{item.author}</div>
                    <div className="caption">{item.role}</div>
                  </div>
                </blockquote>
              ))}
            </SlidingCarousel>
          </div>
        </section>

        {/* ── 6. Shadcn FAQ Accordion ──────────────────────────────────────── */}
        <section className="bento-section">
          <div className="container">
            <div className="bento-section-header">
              <span className="section-eyebrow">{t('faq.eyebrow')}</span>
              <h2 className="section-display-title">{t('faq.title')}</h2>
            </div>
            <Accordion type="single" collapsible defaultValue="faq-1">
              {faqsList.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger>{item.q}</AccordionTrigger>
                  <AccordionContent>{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>

      {/* ── 7. Sticky Consultation CTA ─────────────────────────────────────── */}
      <div className="sticky-mobile-cta" role="region" aria-label={t('sticky.cta')}>
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
            {t('sticky.title')}
          </div>
          <div className="caption">{t('sticky.sub')}</div>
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
          <Calendar size={14} /> {t('sticky.cta')}
        </button>
      </div>

      {/* ── 8. Avatar-Only GitHub Credit Footer ────────────────────────────── */}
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
