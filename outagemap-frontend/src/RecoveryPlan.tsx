
import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock3,
  RefreshCw,
  Server,
  ShieldCheck,
  TrendingDown,
  Zap,
} from 'lucide-react';
import './RecoveryPlan.css';

type Service = {
  id: string;
  name: string;
  criticality: number;
};

type ApiService = {
  serviceId: string;
  name: string;
  criticality: number;
};

type ApiCollection<T> = {
  value?: T[];
  content?: T[];
  data?: T[];
  items?: T[];
};

type RecoveryStep = {
  step: number;
  service_id: string;
  service_name: string;
  recovery_minutes: number;
  impact_before: number;
  impact_after: number;
  impact_reduction: number;
  score: number;
};

type RecoveryResponse = {
  initial_failures: string[];
  recovery_plan: RecoveryStep[];
};

const API_BASE = 'http://localhost:8080';
const API_URL = `${API_BASE}/api/v1/wadir/recovery-plan`;

function getCollection<T>(data: T[] | ApiCollection<T>): T[] {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data.value)) {
    return data.value;
  }

  if (Array.isArray(data.content)) {
    return data.content;
  }

  if (Array.isArray(data.data)) {
    return data.data;
  }

  if (Array.isArray(data.items)) {
    return data.items;
  }

  return [];
}

function RecoveryPlan() {
  const [services, setServices] = useState<Service[]>([]);
  const [selectedFailures, setSelectedFailures] = useState<string[]>([]);
  const [result, setResult] = useState<RecoveryResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadingServices, setLoadingServices] = useState(true);
  const [error, setError] = useState('');
  const [serviceError, setServiceError] = useState('');

  // Load the service inventory from the Java backend.
  useEffect(() => {
    let cancelled = false;

    async function loadServices() {
      try {
        setLoadingServices(true);
        setServiceError('');

        const response = await axios.get<
          ApiService[] | ApiCollection<ApiService>
        >(`${API_BASE}/api/v1/services`);

        const apiServices = getCollection(response.data);

        const mappedServices: Service[] = apiServices.map((service) => ({
          id: String(service.serviceId),
          name: service.name,
          criticality: Number(service.criticality ?? 0),
        }));

        if (!cancelled) {
          setServices(mappedServices);
        }
      } catch {
        if (!cancelled) {
          setServiceError(
            'Could not load services from the Java backend. Check that it is running on port 8080.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingServices(false);
        }
      }
    }

    void loadServices();

    return () => {
      cancelled = true;
    };
  }, []);

  const toggleFailure = (id: string) => {
    setSelectedFailures((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );

    setResult(null);
    setError('');
  };

  const runRecoveryPlan = async () => {
    if (selectedFailures.length === 0) {
      setError(
        'Select at least one failed service to generate a recovery plan.',
      );
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await axios.post<RecoveryResponse>(
        API_URL,
        { failures: selectedFailures },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000,
        },
      );

      setResult(response.data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          setError(
            `Backend error (${err.response.status}): ${
              err.response.data?.message || 'Recovery plan request failed.'
            }`,
          );
        } else if (err.code === 'ECONNABORTED') {
          setError(
            'The recovery plan request timed out. Please try again.',
          );
        } else {
          setError(
            'Cannot connect to the Java backend. Check that it is running on port 8080.',
          );
        }
      } else {
        setError(
          'An unexpected error occurred while generating the plan.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setSelectedFailures([]);
    setResult(null);
    setError('');
  };

  const totalMinutes =
    result?.recovery_plan.reduce(
      (total, item) => total + item.recovery_minutes,
      0,
    ) ?? 0;

  const totalReduction =
    result?.recovery_plan.reduce(
      (total, item) => total + item.impact_reduction,
      0,
    ) ?? 0;

  return (
    <div className="recovery-page">
      <section className="recovery-heading">
        <div>
          <div className="recovery-eyebrow">
            <ShieldCheck size={15} />
            BUSINESS CONTINUITY
          </div>
          <h1>Recovery Plan</h1>
          <p>
            Prioritise service restoration and reduce business impact after
            infrastructure failures.
          </p>
        </div>

        <div className="recovery-engine-status">
          <span />
          WADIR Recovery Engine
          <strong>API</strong>
        </div>
      </section>

      <section className="recovery-intro">
        <div className="recovery-intro-icon">
          <Zap size={21} />
        </div>
        <div>
          <strong>Intelligent recovery prioritisation</strong>
          <p>
            Select the failed services. The WADIR backend will calculate
            their recommended recovery sequence, estimated recovery time,
            and business impact reduction.
          </p>
        </div>
      </section>

      <section className="recovery-selection-panel">
        <div className="recovery-section-heading">
          <div>
            <h3>Select Failed Services</h3>
            <p>Choose the services that need to be restored.</p>
          </div>
          <span className="recovery-selected-count">
            {selectedFailures.length} selected
          </span>
        </div>

        {loadingServices ? (
          <p>Loading services from backend...</p>
        ) : serviceError ? (
          <div className="recovery-error" role="alert">
            <AlertTriangle size={17} />
            {serviceError}
          </div>
        ) : services.length === 0 ? (
          <p>No registered services were returned by the backend.</p>
        ) : (
          <div className="recovery-service-grid">
            {services.map((service) => {
              const selected = selectedFailures.includes(service.id);

              return (
                <button
                  type="button"
                  key={service.id}
                  className={`recovery-service-card ${
                    selected ? 'selected' : ''
                  }`}
                  onClick={() => toggleFailure(service.id)}
                  aria-pressed={selected}
                  disabled={loading}
                >
                  <div className="recovery-service-card-top">
                    <div className="recovery-service-icon">
                      <Server size={18} />
                    </div>
                    {selected ? (
                      <CheckCircle2
                        size={18}
                        className="recovery-selected-icon"
                      />
                    ) : (
                      <Circle
                        size={18}
                        className="recovery-unselected-icon"
                      />
                    )}
                  </div>
                  <strong>{service.name}</strong>
                  <span>
                    {service.id} · Criticality {service.criticality}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="recovery-selection-footer">
          <span>
            {selectedFailures.length
              ? selectedFailures.join(', ')
              : 'No failed services selected'}
          </span>

          <div className="recovery-actions">
            <button
              className="recovery-reset-button"
              onClick={reset}
              disabled={loading}
            >
              <RefreshCw size={14} />
              Reset
            </button>
            <button
              className="recovery-run-button"
              onClick={runRecoveryPlan}
              disabled={
                loading ||
                loadingServices ||
                services.length === 0 ||
                selectedFailures.length === 0
              }
            >
              {loading ? (
                <>
                  <span className="recovery-spinner" />
                  Calculating...
                </>
              ) : (
                <>
                  <Zap size={15} />
                  Generate Recovery Plan
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="recovery-error" role="alert">
            <AlertTriangle size={17} />
            {error}
          </div>
        )}
      </section>

      {result && (
        <section className="recovery-results">
          <div className="recovery-results-heading">
            <div>
              <div className="recovery-eyebrow">
                <Activity size={15} />
                RECOVERY ANALYSIS
              </div>
              <h2>Recommended Recovery Sequence</h2>
              <p>
                Recovery steps returned by the OutageMap Java WADIR API.
              </p>
            </div>
            <span className="recovery-complete-badge">
              <CheckCircle2 size={14} />
              Plan generated
            </span>
          </div>

          <div className="recovery-summary-grid">
            <div className="recovery-summary-card">
              <span>Services to Recover</span>
              <strong>{result.recovery_plan.length}</strong>
              <small>Recommended recovery steps</small>
            </div>
            <div className="recovery-summary-card">
              <span>Total Recovery Time</span>
              <strong>{totalMinutes.toFixed(0)} min</strong>
              <small>Sum of estimated step times</small>
            </div>
            <div className="recovery-summary-card">
              <span>Total Impact Reduction</span>
              <strong>{totalReduction.toFixed(1)}</strong>
              <small>Combined step reductions</small>
            </div>
            <div className="recovery-summary-card">
              <span>Initial Failures</span>
              <strong>{result.initial_failures.length}</strong>
              <small>Services selected for recovery</small>
            </div>
          </div>

          <div className="recovery-plan-panel">
            <div className="recovery-panel-heading">
              <div>
                <h3>Recovery Priority Timeline</h3>
                <p>
                  Follow the sequence recommended by the recovery engine.
                </p>
              </div>
              <span>{result.recovery_plan.length} steps</span>
            </div>

            {result.recovery_plan.length > 0 ? (
              <div className="recovery-timeline">
                {result.recovery_plan.map((item, index) => (
                  <div className="recovery-timeline-item" key={item.step}>
                    <div className="recovery-timeline-marker">
                      <span>{item.step}</span>
                      {index !== result.recovery_plan.length - 1 && (
                        <div className="recovery-timeline-line" />
                      )}
                    </div>

                    <div className="recovery-step-card">
                      <div className="recovery-step-top">
                        <div className="recovery-step-service">
                          <div className="recovery-step-icon">
                            <Server size={18} />
                          </div>
                          <div>
                            <span>RECOVERY STEP {item.step}</span>
                            <h4>{item.service_name}</h4>
                            <small>{item.service_id}</small>
                          </div>
                        </div>

                        <div className="recovery-score">
                          <span>Priority score</span>
                          <strong>{item.score.toFixed(1)}</strong>
                        </div>
                      </div>

                      <div className="recovery-step-metrics">
                        <div>
                          <Clock3 size={15} />
                          <span>Recovery time</span>
                          <strong>{item.recovery_minutes} min</strong>
                        </div>
                        <div>
                          <Activity size={15} />
                          <span>Impact before</span>
                          <strong>{item.impact_before.toFixed(1)}</strong>
                        </div>
                        <div>
                          <TrendingDown size={15} />
                          <span>Impact reduction</span>
                          <strong className="recovery-reduction">
                            -{item.impact_reduction.toFixed(1)}
                          </strong>
                        </div>
                        <div>
                          <CheckCircle2 size={15} />
                          <span>Impact after</span>
                          <strong>{item.impact_after.toFixed(1)}</strong>
                        </div>
                      </div>

                      <div className="recovery-impact-comparison">
                        <div className="recovery-impact-labels">
                          <span>Business impact reduction</span>
                          <strong>
                            {item.impact_before > 0
                              ? `${Math.round(
                                  (item.impact_reduction /
                                    item.impact_before) *
                                    100,
                                )}%`
                              : '0%'}
                          </strong>
                        </div>
                        <div className="recovery-impact-track">
                          <div
                            className="recovery-impact-fill"
                            style={{
                              width: `${
                                item.impact_before > 0
                                  ? Math.min(
                                      100,
                                      (item.impact_reduction /
                                        item.impact_before) *
                                        100,
                                    )
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="recovery-empty">
                The backend returned no recovery steps for these failures.
              </div>
            )}
          </div>

          <div className="recovery-final-impact">
            <div className="recovery-final-icon">
              <CheckCircle2 size={21} />
            </div>
            <div>
              <strong>Recovery plan calculation completed</strong>
              <p>
                The backend has provided {result.recovery_plan.length}{' '}
                recommended recovery steps for{' '}
                {result.initial_failures.length} initial failures.
              </p>
            </div>
            <div className="recovery-final-value">
              <span>Final impact</span>
              <strong>
                {result.recovery_plan.length
                  ? result.recovery_plan[
                      result.recovery_plan.length - 1
                    ].impact_after.toFixed(1)
                  : '—'}
              </strong>
            </div>
          </div>

          <div className="recovery-info-note">
            <AlertTriangle size={16} />
            <span>
              Recovery times are backend estimates. The displayed total is
              the sum of individual step estimates, not a guaranteed
              real-world restoration duration.
            </span>
          </div>
        </section>
      )}
    </div>
  );
}

export default RecoveryPlan;
