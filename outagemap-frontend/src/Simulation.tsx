
import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Play,
  RotateCcw,
  Server,
  ShieldAlert,
  XCircle,
  Zap,
} from 'lucide-react';
import './Simulation.css';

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

type SimulationResult = {
  initial_failures: string[];
  service_states: Record<string, string>;
  workflow_disruption: Record<string, number>;
  business_impact: number;
  severity: string;
  affected_services: string[];
};

type ApiCollection<T> = {
  value?: T[];
  content?: T[];
  data?: T[];
  items?: T[];
};

const API_BASE = 'http://localhost:8080';
const SIMULATION_API = `${API_BASE}/api/v1/wadir/simulate`;

const workflowNames: Record<string, string> = {
  W1: 'Customer Login',
  W2: 'Order Checkout',
  W3: 'Notifications',
  W4: 'Recommendations',
};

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

function Simulation() {
  const [services, setServices] = useState<Service[]>([]);
  const [selectedFailures, setSelectedFailures] = useState<string[]>([]);
  const [result, setResult] = useState<SimulationResult | null>(null);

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
      } catch (err) {
        if (!cancelled) {
          setServiceError(
            axios.isAxiosError(err)
              ? 'Could not load services from the Java backend.'
              : 'An unexpected error occurred while loading services.',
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

  const toggleFailure = (serviceId: string) => {
    setSelectedFailures((current) =>
      current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId],
    );

    setResult(null);
    setError('');
  };

  const runSimulation = async () => {
    if (selectedFailures.length === 0) {
      setError('Please select at least one service failure.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await axios.post<SimulationResult>(
        SIMULATION_API,
        { failures: selectedFailures },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 15000,
        },
      );

      setResult(response.data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          setError(
            `Backend error (${err.response.status}): ${
              err.response.data?.message || 'The simulation request failed.'
            }`,
          );
        } else if (err.code === 'ECONNABORTED') {
          setError('The simulation request timed out. Please try again.');
        } else {
          setError(
            'Cannot connect to the Java backend. Make sure it is running on port 8080 and that CORS allows the frontend.',
          );
        }
      } else {
        setError(
          'An unexpected error occurred while running the simulation.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const resetSimulation = () => {
    setSelectedFailures([]);
    setResult(null);
    setError('');
  };

  const getServiceName = (id: string) =>
    services.find((service) => service.id === id)?.name ?? id;

  const formatPercentage = (value: number) =>
    `${Math.round(value * 100)}%`;

  const severityClass = result?.severity.toLowerCase() ?? 'unknown';

  return (
    <div className="simulation-page">
      <section className="simulation-heading">
        <div>
          <div className="simulation-eyebrow">
            <Activity size={15} />
            FAILURE ANALYSIS ENGINE
          </div>
          <h1>Failure Simulation</h1>
          <p>
            Simulate infrastructure failures and analyse their impact on
            dependent services and business workflows.
          </p>
        </div>

        <div className="simulation-engine-status">
          <span className="simulation-online-dot" />
          WADIR Engine
          <strong>API</strong>
        </div>
      </section>

      <section className="simulation-intro">
        <div className="simulation-intro-icon">
          <Zap size={22} />
        </div>
        <div>
          <strong>What-if failure analysis</strong>
          <p>
            Select one or more infrastructure services to mark as failed.
            The WADIR engine will calculate downstream service availability
            and business workflow disruption.
          </p>
        </div>
      </section>

      <section className="simulation-selection-panel">
        <div className="simulation-section-heading">
          <div>
            <h3>Select Failed Services</h3>
            <p>Choose the services you want to simulate as unavailable.</p>
          </div>

          <span className="simulation-selected-count">
            {selectedFailures.length} selected
          </span>
        </div>

        {loadingServices ? (
          <p>Loading services from backend...</p>
        ) : serviceError ? (
          <div className="simulation-error" role="alert">
            <AlertTriangle size={17} />
            {serviceError}
          </div>
        ) : services.length === 0 ? (
          <p>No registered services were returned by the backend.</p>
        ) : (
          <div className="simulation-service-grid">
            {services.map((service) => {
              const selected = selectedFailures.includes(service.id);

              return (
                <button
                  type="button"
                  key={service.id}
                  className={`simulation-service-card ${
                    selected ? 'selected' : ''
                  }`}
                  onClick={() => toggleFailure(service.id)}
                  aria-pressed={selected}
                  disabled={loading}
                >
                  <div className="simulation-service-card-top">
                    <div className="simulation-service-icon">
                      <Server size={18} />
                    </div>

                    {selected ? (
                      <CheckCircle2
                        className="simulation-selected-icon"
                        size={18}
                      />
                    ) : (
                      <Circle
                        className="simulation-unselected-icon"
                        size={18}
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

        <div className="simulation-selection-footer">
          <span>
            {selectedFailures.length === 0
              ? 'No failure selected'
              : selectedFailures
                  .map((id) => `${id}: ${getServiceName(id)}`)
                  .join(' · ')}
          </span>

          <div className="simulation-actions">
            <button
              className="simulation-reset-button"
              onClick={resetSimulation}
              disabled={loading}
            >
              <RotateCcw size={15} />
              Reset
            </button>

            <button
              className="simulation-run-button"
              onClick={runSimulation}
              disabled={
                loading ||
                loadingServices ||
                services.length === 0 ||
                selectedFailures.length === 0
              }
            >
              {loading ? (
                <>
                  <span className="simulation-spinner" />
                  Running...
                </>
              ) : (
                <>
                  <Play size={15} fill="currentColor" />
                  Run Simulation
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="simulation-error" role="alert">
            <AlertTriangle size={17} />
            {error}
          </div>
        )}
      </section>

      {result && (
        <section className="simulation-results">
          <div className="simulation-results-heading">
            <div>
              <div className="simulation-eyebrow">
                <Activity size={15} />
                ANALYSIS RESULTS
              </div>
              <h2>Simulation Results</h2>
              <p>
                Results returned by the OutageMap Java WADIR API.
              </p>
            </div>

            <span className={`simulation-severity ${severityClass}`}>
              <ShieldAlert size={15} />
              {result.severity} Severity
            </span>
          </div>

          <div className="simulation-result-summary">
            <div className="simulation-result-card impact">
              <span>Business Impact</span>
              <strong>{Number(result.business_impact).toFixed(1)}</strong>
              <small>Calculated impact score</small>
            </div>

            <div className="simulation-result-card failed">
              <span>Initial Failures</span>
              <strong>{result.initial_failures.length}</strong>
              <small>Selected failed services</small>
            </div>

            <div className="simulation-result-card affected">
              <span>Affected Services</span>
              <strong>{result.affected_services.length}</strong>
              <small>Services reported affected</small>
            </div>

            <div className="simulation-result-card available">
              <span>Available Services</span>
              <strong>
                {
                  Object.values(result.service_states).filter(
                    (state) => state.toLowerCase() === 'available',
                  ).length
                }
              </strong>
              <small>Services remaining available</small>
            </div>
          </div>

          <div className="simulation-results-grid">
            <div className="simulation-result-panel">
              <div className="simulation-panel-heading">
                <div>
                  <h3>Service Availability</h3>
                  <p>Availability calculated by the WADIR engine</p>
                </div>
              </div>

              <div className="simulation-state-list">
                {Object.entries(result.service_states).map(
                  ([serviceId, state]) => {
                    const unavailable =
                      state.toLowerCase() !== 'available';

                    return (
                      <div className="simulation-state-row" key={serviceId}>
                        <div className="simulation-state-service">
                          <span
                            className={`simulation-state-indicator ${
                              unavailable ? 'unavailable' : 'available'
                            }`}
                          />
                          <div>
                            <strong>{getServiceName(serviceId)}</strong>
                            <span>{serviceId}</span>
                          </div>
                        </div>

                        <span
                          className={`simulation-state-badge ${
                            unavailable ? 'unavailable' : 'available'
                          }`}
                        >
                          {unavailable ? (
                            <XCircle size={13} />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                          {state}
                        </span>
                      </div>
                    );
                  },
                )}
              </div>
            </div>

            <div className="simulation-result-panel">
              <div className="simulation-panel-heading">
                <div>
                  <h3>Workflow Disruption</h3>
                  <p>Business workflow impact from the failure</p>
                </div>
              </div>

              <div className="simulation-workflow-list">
                {Object.entries(result.workflow_disruption).map(
                  ([workflowId, disruption]) => (
                    <div
                      className="simulation-workflow-row"
                      key={workflowId}
                    >
                      <div className="simulation-workflow-info">
                        <strong>
                          {workflowNames[workflowId] ?? workflowId}
                        </strong>
                        <span>{workflowId}</span>
                      </div>

                      <div className="simulation-workflow-impact">
                        <strong>
                          {formatPercentage(disruption)}
                        </strong>
                        <div className="simulation-impact-track">
                          <div
                            className="simulation-impact-fill"
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(100, disruption * 100),
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>

              <div className="simulation-workflow-note">
                100% indicates complete workflow disruption; 0% indicates
                no calculated disruption.
              </div>
            </div>
          </div>

          <div className="simulation-affected-panel">
            <div className="simulation-panel-heading">
              <div>
                <h3>Affected Services</h3>
                <p>Services identified by the backend as affected</p>
              </div>
              <span>{result.affected_services.length} services</span>
            </div>

            <div className="simulation-affected-list">
              {result.affected_services.length > 0 ? (
                result.affected_services.map((id) => (
                  <span className="simulation-affected-chip" key={id}>
                    <AlertTriangle size={13} />
                    {getServiceName(id)}
                    <small>{id}</small>
                  </span>
                ))
              ) : (
                <span className="simulation-no-affected">
                  No affected services reported.
                </span>
              )}
            </div>
          </div>

          <div className="simulation-result-footer">
            <CheckCircle2 size={16} />
            Simulation completed successfully using the Java WADIR API.
          </div>
        </section>
      )}
    </div>
  );
}

export default Simulation;
