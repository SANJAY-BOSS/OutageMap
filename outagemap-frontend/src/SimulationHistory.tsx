
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { History, RefreshCw, AlertCircle } from 'lucide-react';

const API_BASE = 'http://localhost:8080';

type SimulationHistoryRecord = {
  id: number;
  failedServices: string;
  businessImpact: number | null;
  severity: string | null;
  simulationResult: string;
  createdAt: string;
};

function SimulationHistory() {
  const [records, setRecords] = useState<SimulationHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await axios.get<SimulationHistoryRecord[]>(
        `${API_BASE}/api/v1/simulation-history`
      );
      setRecords(Array.isArray(response.data) ? response.data : []);
    } catch {
      setError('Could not load simulation history. Check the Java backend.');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const formatDate = (value: string) => {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString();
  };

  const severityClass = (severity: string) => {
    const value = severity.toLowerCase();

    if (value === 'high' || value === 'critical') {
      return 'error-badge';
    }

    if (value === 'medium' || value === 'moderate') {
      return 'health-badge';
    }

    return 'ready-badge';
  };

  return (
    <>
      <section className="welcome-section">
        <div>
          <div className="eyebrow">
            <History size={15} />
            SIMULATION RECORDS
          </div>

          <h1>Simulation History</h1>
          <p>
            Review previous outage simulations and their business impact.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={() => void loadHistory()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </section>

      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: 12,
            marginBottom: 16,
            border: '1px solid #fecaca',
            borderRadius: 8,
            color: '#b91c1c',
            background: '#fef2f2',
            fontSize: 12,
          }}
        >
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      <section className="panel" style={{ padding: 20 }}>
        <div className="panel-header">
          <div>
            <h3>Previous Simulations</h3>
            <p>{records.length} saved simulations</p>
          </div>
        </div>

        {loading && <p>Loading simulation history...</p>}

        {!loading && !error && records.length === 0 && (
          <p>
            No simulations have been saved yet. Run a simulation to create
            the first history record.
          </p>
        )}

        {!loading && records.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ textAlign: 'left' }}>
                  <th style={{ padding: 12 }}>ID</th>
                  <th style={{ padding: 12 }}>Failed services</th>
                  <th style={{ padding: 12 }}>Business impact</th>
                  <th style={{ padding: 12 }}>Severity</th>
                  <th style={{ padding: 12 }}>Date and time</th>
                </tr>
              </thead>

              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td style={{ padding: 12 }}>{record.id}</td>
                    <td style={{ padding: 12 }}>
                      {record.failedServices || '—'}
                    </td>
                    <td style={{ padding: 12 }}>
                      {record.businessImpact == null
                        ? '—'
                        : record.businessImpact.toFixed(1)}
                    </td>
                    <td style={{ padding: 12 }}>
                      {record.severity ? (
                        <span className={severityClass(record.severity)}>
                          {record.severity}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td style={{ padding: 12 }}>
                      {formatDate(record.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default SimulationHistory;
