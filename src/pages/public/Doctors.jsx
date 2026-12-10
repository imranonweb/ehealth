import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Star, MapPin, Clock, Stethoscope, Video, Building2 } from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { AppointmentBookingModal } from '../../components/appointments/AppointmentBookingModal';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/shadcn/Tabs';
import { Badge } from '../../components/ui/shadcn/Badge';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  CURATED_DOCTORS,
  DOCTOR_SPECIALTIES,
  appointmentService,
} from '../../services/appointmentService';
import './Landing.css';

export function Doctors() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [specialty, setSpecialty] = useState('All');
  const [mode, setMode] = useState('all');
  const [doctors, setDoctors] = useState(CURATED_DOCTORS);
  const [bookingDoctor, setBookingDoctor] = useState(null);

  useEffect(() => {
    let active = true;
    appointmentService.listDoctors({ query, specialty, mode }).then((list) => {
      if (active) setDoctors(list);
    });
    return () => {
      active = false;
    };
  }, [query, specialty, mode]);

  const handleQueryChange = (val) => {
    setQuery(val);
    if (val.trim()) {
      setSearchParams({ q: val }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="landing-page" style={{ paddingBottom: 0 }}>
      <PublicNavbar />

      <main className="bento-section" style={{ flex: 1 }}>
        <div className="container">
          <div className="bento-section-header">
            <span className="section-eyebrow">
              <Stethoscope size={14} /> {t('doctors.eyebrow')}
            </span>
            <h1 className="section-display-title">{t('doctors.pageTitle')}</h1>
            <p className="section-lead">{t('doctors.pageLead')}</p>
          </div>

          <div className="doctor-filter-toolbar">
            <div className="doctor-filter-toolbar-top">
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={16} className="input-icon" />
                <input
                  type="search"
                  className="input has-icon"
                  placeholder={t('doctors.filterPlaceholder')}
                  aria-label={t('doctors.filterPlaceholder')}
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                />
              </div>

              <Tabs value={mode} onValueChange={setMode}>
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
                  className={`filter-pill-btn ${specialty === spec ? 'active' : ''}`}
                  onClick={() => setSpecialty(spec)}
                >
                  {t(`spec.${spec}`, spec)}
                </button>
              ))}
            </div>
          </div>

          {doctors.length === 0 ? (
            <div className="bento-card" style={{ textAlign: 'center', padding: 48 }}>
              <h2 className="h3" style={{ marginBottom: 8 }}>{t('doctors.noMatchTitle')}</h2>
              <p className="body-sm text-muted" style={{ marginBottom: 16 }}>{t('doctors.noMatchDesc')}</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  handleQueryChange('');
                  setSpecialty('All');
                  setMode('all');
                }}
              >
                {t('doctors.resetFilters')}
              </button>
            </div>
          ) : (
            <div className="doctors-spotlight-grid">
              {doctors.map((doc) => (
                <article key={doc.id} className="doctor-spotlight-card">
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
                      <h2 className="h3" style={{ marginTop: 6, marginBottom: 2 }}>{doc.name}</h2>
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
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      {doc.telemedicineSupported && (
                        <Badge variant="sky">
                          <Video size={11} /> {t('common.telemedicine')}
                        </Badge>
                      )}
                      {doc.inPersonSupported && (
                        <Badge variant="emerald">
                          <Building2 size={11} /> {t('common.inPerson')}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', marginTop: 'auto' }}>
                    <div>
                      <div className="caption">{t('doctors.feeLabel')}</div>
                      <strong style={{ fontSize: '1rem' }}>৳{doc.feeBdt}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setBookingDoctor(doc)}
                    >
                      {t('common.bookAppointment')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>

      <PublicFooter />

      <AppointmentBookingModal
        isOpen={Boolean(bookingDoctor)}
        onClose={() => setBookingDoctor(null)}
        initialDoctor={bookingDoctor}
      />
    </div>
  );
}
