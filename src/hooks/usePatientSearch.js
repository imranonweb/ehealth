import { useState, useCallback, useRef, useEffect } from 'react';
import { searchService } from '../services/searchService';

/**
 * Hook for patient search with debouncing and stale-response cancellation.
 */
export function usePatientSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const reqSeqRef = useRef(0);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const runSearch = useCallback(async (q, seq) => {
    setLoading(true);
    setError(null);
    try {
      const data = await searchService.searchPatients(q);
      if (seq === reqSeqRef.current) {
        setResults(data);
      }
    } catch (err) {
      if (seq === reqSeqRef.current) {
        setError(err.message || 'Search failed');
        setResults([]);
      }
    } finally {
      if (seq === reqSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const search = useCallback((q) => {
    setQuery(q);
    const seq = ++reqSeqRef.current;
    if (timerRef.current) clearTimeout(timerRef.current);

    if (!q || q.trim().length < 3) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    timerRef.current = setTimeout(() => runSearch(q, seq), 350);
  }, [runSearch]);

  const selectPatient = useCallback((patient) => {
    setSelectedPatient(patient);
    setQuery(patient.full_name);
    setResults([]);
  }, []);

  const clearSelection = useCallback(() => {
    ++reqSeqRef.current;
    if (timerRef.current) clearTimeout(timerRef.current);
    setSelectedPatient(null);
    setQuery('');
    setResults([]);
    setLoading(false);
  }, []);

  return {
    query,
    results,
    loading,
    error,
    selectedPatient,
    search,
    selectPatient,
    clearSelection,
  };
}
