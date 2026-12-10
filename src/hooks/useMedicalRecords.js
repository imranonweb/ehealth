import { useState, useEffect, useCallback, useRef } from 'react';
import { patientService } from '../services/patientService';

function useAsyncQuery(fetcher, deps) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);
  const seqRef = useRef(0);

  const refresh = useCallback(() => {
    setTick((n) => n + 1);
  }, []);

  useEffect(() => {
    const seq = ++seqRef.current;
    let active = true;

    Promise.resolve()
      .then(() => {
        if (active && seq === seqRef.current) {
          setLoading(true);
          setError(null);
        }
        return fetcher();
      })
      .then((res) => {
        if (active && seq === seqRef.current) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active && seq === seqRef.current) {
          setError(err?.message || 'Failed to load data');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { data, loading, error, refresh };
}

export function useMedicalRecords({ type = null, page = 1, perPage = 20, search = '' } = {}) {
  const { data, loading, error, refresh } = useAsyncQuery(
    () => patientService.getMedicalHistory({ page, perPage, type, search }),
    [page, perPage, type, search]
  );
  return {
    records: data?.records ?? [],
    total: data?.total ?? 0,
    loading,
    error,
    refresh,
  };
}

export function usePatientPrescriptions({ page = 1, perPage = 20, search = '' } = {}) {
  const { data, loading, error, refresh } = useAsyncQuery(
    () => patientService.getPrescriptions({ page, perPage, search }),
    [page, perPage, search]
  );
  return {
    prescriptions: data?.prescriptions ?? [],
    total: data?.total ?? 0,
    loading,
    error,
    refresh,
  };
}

export function usePatientReports({ page = 1, perPage = 20, search = '' } = {}) {
  const { data, loading, error, refresh } = useAsyncQuery(
    () => patientService.getDiagnosticReports({ page, perPage, search }),
    [page, perPage, search]
  );
  return {
    reports: data?.reports ?? [],
    total: data?.total ?? 0,
    loading,
    error,
    refresh,
  };
}

export function usePatientVisits({ page = 1, perPage = 20, search = '' } = {}) {
  const { data, loading, error, refresh } = useAsyncQuery(
    () => patientService.getHospitalVisits({ page, perPage, search }),
    [page, perPage, search]
  );
  return {
    visits: data?.visits ?? [],
    total: data?.total ?? 0,
    loading,
    error,
    refresh,
  };
}

export function usePatientProviders() {
  const { data, loading, error, refresh } = useAsyncQuery(
    () => patientService.getProviders(),
    []
  );
  return {
    providers: data ?? [],
    loading,
    error,
    refresh,
  };
}

export function usePatientAccessRequests() {
  const { data, loading, error, refresh } = useAsyncQuery(
    () => patientService.getPendingAccessRequests(),
    []
  );
  return {
    requests: data ?? [],
    loading,
    error,
    refresh,
  };
}

export function usePatientDashboardStats() {
  const { data, loading, error, refresh } = useAsyncQuery(
    () => patientService.getDashboardStats(),
    []
  );
  return {
    stats: data,
    loading,
    error,
    refresh,
  };
}
