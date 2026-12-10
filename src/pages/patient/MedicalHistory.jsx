import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Pill, FlaskConical, BedDouble, RefreshCw } from 'lucide-react';
import { useMedicalRecords } from '../../hooks/useMedicalRecords';
import { MedicalTimeline } from '../../components/records/MedicalTimeline';
import { RecordDetailDrawer } from '../../components/records/RecordDetailDrawer';
import { Pagination } from '../../components/ui/Pagination';

const PER_PAGE = 20;

export function MedicalHistory() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('search') || '';
  const [filterType, setFilterType] = useState('');
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { records, total, loading, error, refresh } = useMedicalRecords({
    type: filterType || null,
    search: debouncedSearch,
    page,
    perPage: PER_PAGE,
  });

  const handleViewDetail = (record) => {
    setSelectedRecord(record);
    setDrawerOpen(true);
  };

  const handleFilterChange = (type) => {
    setFilterType(type);
    setPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchInput(e.target.value);
    setPage(1);
  };

  return (
    <div className="dashboard-container">
      <div className="page-header" style={{ marginBottom: 'var(--sp-6)' }}>
        <div>
          <h1 className="page-title">Medical History Timeline</h1>
          <p className="page-sub">
            Your unified, lifetime clinical history across all treating doctors, labs, and hospitals.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={refresh}
          disabled={loading}
          title="Refresh timeline records"
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh Timeline
        </button>
      </div>

      <div className="card" style={{ padding: 'var(--sp-4)', marginBottom: 'var(--sp-6)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
            <Search size={16} className="input-icon" />
            <input
              type="text"
              className="input has-icon"
              aria-label="Search medical timeline"
              placeholder="Search diagnoses, doctors, hospital departments, or lab tests..."
              value={searchInput}
              onChange={handleSearchChange}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${filterType === '' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => handleFilterChange('')}
            >
              All Records
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterType === 'prescription' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => handleFilterChange('prescription')}
            >
              <Pill size={14} /> Prescriptions
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterType === 'diagnostic_report' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => handleFilterChange('diagnostic_report')}
            >
              <FlaskConical size={14} /> Lab Reports
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterType === 'hospital_visit' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => handleFilterChange('hospital_visit')}
            >
              <BedDouble size={14} /> Hospital Encounters
            </button>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 'var(--sp-6)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-5)' }}>
          <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            Showing {records.length} of {total} {filterType ? filterType.replace('_', ' ') : 'clinical'} record(s)
          </div>
        </div>

        <MedicalTimeline
          records={records}
          loading={loading}
          error={error}
          onViewDetail={handleViewDetail}
          emptyMessage="No clinical records match your current filter or search criteria."
        />

        <Pagination
          page={page}
          perPage={PER_PAGE}
          total={total}
          onPageChange={setPage}
        />
      </div>

      <RecordDetailDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        record={selectedRecord}
      />
    </div>
  );
}
