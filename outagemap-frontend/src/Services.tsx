
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

import {
  Search,
  Server,
  Database,
  ShieldCheck,
  Package,
  CreditCard,
  Sparkles,
  Mail,
  Bell,
  Network,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Activity,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

import './Services.css';

const API_BASE = 'http://localhost:8080';

type Service = {
  id: string;
  name: string;
  criticality: number;
  recoveryTime: number;
  description: string;
};

type ApiService = {
  serviceId: string;
  name: string;
  criticality: number;
  recoveryMinutes: number;
  description?: string;
};

type ApiCollection<T> = {
  value?: T[];
  content?: T[];
};

type Dependency = {
  from: string;
  to: string;
  type: 'REQUIRED' | 'ALTERNATIVE' | 'OPTIONAL';
};

// Existing configured dependency relationships.
// These remain local until a dependency GET endpoint is available.
const dependencies: Dependency[] = [
  { from: 'S1', to: 'S3', type: 'REQUIRED' },
  { from: 'S1', to: 'S2', type: 'REQUIRED' },
  { from: 'S4', to: 'S6', type: 'ALTERNATIVE' },
  { from: 'S5', to: 'S6', type: 'ALTERNATIVE' },
  { from: 'S6', to: 'S3', type: 'REQUIRED' },
  { from: 'S7', to: 'S3', type: 'REQUIRED' },
  { from: 'S3', to: 'S2', type: 'REQUIRED' },
  { from: 'S8', to: 'S2', type: 'OPTIONAL' },
  { from: 'S9', to: 'S10', type: 'REQUIRED' },
];

function ServiceIcon({ id }: { id: string }) {
  const props = { size: 20 };

  switch (id) {
    case 'S1':
      return <ShieldCheck {...props} />;
    case 'S2':
      return <Server {...props} />;
    case 'S3':
      return <Network {...props} />;
    case 'S4':
    case 'S5':
      return <Database {...props} />;
    case 'S6':
      return <Package {...props} />;
    case 'S7':
      return <CreditCard {...props} />;
    case 'S8':
      return <Sparkles {...props} />;
    case 'S9':
      return <Mail {...props} />;
    case 'S10':
      return <Bell {...props} />;
    default:
      return <Server {...props} />;
  }
}

function getServices(data: ApiService[] | ApiCollection<ApiService>): Service[] {
  const records = Array.isArray(data)
    ? data
    : Array.isArray(data.value)
      ? data.value
      : Array.isArray(data.content)
        ? data.content
        : [];

  return records.map((item) => ({
    id: item.serviceId,
    name: item.name,
    criticality: item.criticality,
    recoveryTime: item.recoveryMinutes,
    description: item.description ?? 'No description available.',
  }));
}

function Services() {
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadServices() {
    setLoading(true);
    setError('');

    try {
      const response = await axios.get<
        ApiService[] | ApiCollection<ApiService>
      >(`${API_BASE}/api/v1/services`);

      const loadedServices = getServices(response.data);

      setServices(loadedServices);
    } catch (err) {
      console.error('Failed to load services:', err);
      setError(
        'Unable to load services from the Java backend. Check that the backend is running on port 8080.'
      );
      setServices([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadServices();
  }, []);

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesSearch =
        service.name.toLowerCase().includes(search.toLowerCase()) ||
        service.id.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === 'ALL' ||
        (filter === 'HIGH' && service.criticality >= 85) ||
        (filter === 'MEDIUM' &&
          service.criticality >= 50 &&
          service.criticality < 85) ||
        (filter === 'LOW' && service.criticality < 50);

      return matchesSearch && matchesFilter;
    });
  }, [services, search, filter]);

  const selectedService = services.find(
    (service) => service.id === selectedId
  );

  const incoming = dependencies.filter(
    (dependency) => dependency.to === selectedId
  );

  const outgoing = dependencies.filter(
    (dependency) => dependency.from === selectedId
  );

  const criticalityLabel = (value: number) => {
    if (value >= 85) return 'High';
    if (value >= 50) return 'Medium';
    return 'Low';
  };

  const highCount = services.filter(
    (service) => service.criticality >= 85
  ).length;

  const mediumCount = services.filter(
    (service) =>
      service.criticality >= 50 && service.criticality < 85
  ).length;

  const lowCount = services.filter(
    (service) => service.criticality < 50
  ).length;

  return (
    <div className="services-page">
      <section className="services-heading">
        <div>
          <div className="services-eyebrow">
            <Server size={15} />
            INFRASTRUCTURE INVENTORY
          </div>
          <h1>Services</h1>
          <p>
            Manage registered infrastructure services and inspect their
            criticality and dependency relationships.
          </p>
        </div>

        <div className="services-total">
          <Server size={17} />
          {services.length} Registered Services
        </div>
      </section>

      <section className="services-summary">
        <div className="services-summary-card">
          <span>Total Services</span>
          <strong>{loading ? '—' : services.length}</strong>
          <small>Registered services</small>
        </div>

        <div className="services-summary-card">
          <span>High Criticality</span>
          <strong className="high-number">
            {loading ? '—' : highCount}
          </strong>
          <small>Criticality 85 and above</small>
        </div>

        <div className="services-summary-card">
          <span>Medium Criticality</span>
          <strong className="medium-number">
            {loading ? '—' : mediumCount}
          </strong>
          <small>Criticality 50–84</small>
        </div>

        <div className="services-summary-card">
          <span>Low Criticality</span>
          <strong className="low-number">
            {loading ? '—' : lowCount}
          </strong>
          <small>Criticality below 50</small>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 14,
            marginBottom: 16,
            border: '1px solid #fecaca',
            borderRadius: 8,
            color: '#b91c1c',
            background: '#fef2f2',
            fontSize: 13,
          }}
        >
          <AlertCircle size={18} />
          {error}
          <button
            onClick={() => void loadServices()}
            style={{
              marginLeft: 'auto',
              border: '1px solid #fecaca',
              background: 'white',
              borderRadius: 6,
              padding: '6px 10px',
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      )}

      <section className="services-table-panel">
        <div className="services-table-heading">
          <div>
            <h3>Registered Services</h3>
            <p>Live service inventory from the Java backend</p>
          </div>

          <span className="services-count">
            Showing {filteredServices.length} of {services.length}
          </span>
        </div>

        <div className="services-controls">
          <div className="services-search">
            <Search size={17} />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search service name or ID..."
              aria-label="Search services"
            />

            {search && (
              <button
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter by criticality"
          >
            <option value="ALL">All criticality levels</option>
            <option value="HIGH">High criticality</option>
            <option value="MEDIUM">Medium criticality</option>
            <option value="LOW">Low criticality</option>
          </select>

          <button
            onClick={() => void loadServices()}
            disabled={loading}
            className="service-details-button"
          >
            <RefreshCw size={14} />
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        <div className="services-table-scroll">
          <table className="services-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Service ID</th>
                <th>Criticality</th>
                <th>Level</th>
                <th>Recovery Time</th>
                <th>Dependencies</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} className="services-empty">
                    Loading services from the backend...
                  </td>
                </tr>
              )}

              {!loading &&
                filteredServices.map((service) => {
                  const incomingCount = dependencies.filter(
                    (dependency) => dependency.to === service.id
                  ).length;

                  const outgoingCount = dependencies.filter(
                    (dependency) => dependency.from === service.id
                  ).length;

                  return (
                    <tr key={service.id}>
                      <td>
                        <div className="service-table-name">
                          <div className="service-table-icon">
                            <ServiceIcon id={service.id} />
                          </div>
                          <strong>{service.name}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="service-id-badge">
                          {service.id}
                        </span>
                      </td>

                      <td>
                        <div className="criticality-cell">
                          <strong>{service.criticality}</strong>
                          <div className="criticality-track">
                            <div
                              className={`criticality-fill ${criticalityLabel(
                                service.criticality
                              ).toLowerCase()}`}
                              style={{
                                width: `${service.criticality}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`criticality-badge ${criticalityLabel(
                            service.criticality
                          ).toLowerCase()}`}
                        >
                          {criticalityLabel(service.criticality)}
                        </span>
                      </td>

                      <td>{service.recoveryTime} minutes</td>

                      <td>
                        <span className="dependency-count-badge">
                          <ArrowDownLeft size={13} />
                          {incomingCount}
                        </span>
                        <span className="dependency-count-badge outgoing">
                          <ArrowUpRight size={13} />
                          {outgoingCount}
                        </span>
                      </td>

                      <td>
                        <button
                          className="service-details-button"
                          onClick={() =>
                            setSelectedId(
                              selectedId === service.id
                                ? null
                                : service.id
                            )
                          }
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  );
                })}

              {!loading && filteredServices.length === 0 && !error && (
                <tr>
                  <td colSpan={7} className="services-empty">
                    No services match your search or filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedService && (
        <section className="service-detail-card">
          <div className="service-detail-header">
            <div className="service-table-icon detail-large-icon">
              <ServiceIcon id={selectedService.id} />
            </div>

            <div>
              <h3>{selectedService.name}</h3>
              <span>
                {selectedService.id} · Criticality{' '}
                {selectedService.criticality}
              </span>
            </div>

            <button
              className="service-detail-close"
              onClick={() => setSelectedId(null)}
              aria-label="Close details"
            >
              <X size={19} />
            </button>
          </div>

          <p className="service-detail-description">
            {selectedService.description}
          </p>

          <div className="service-detail-metrics">
            <div>
              <span>Recovery estimate</span>
              <strong>{selectedService.recoveryTime} minutes</strong>
            </div>
            <div>
              <span>Criticality level</span>
              <strong>
                {criticalityLabel(selectedService.criticality)}
              </strong>
            </div>
            <div>
              <span>Incoming dependencies</span>
              <strong>{incoming.length}</strong>
            </div>
            <div>
              <span>Outgoing dependencies</span>
              <strong>{outgoing.length}</strong>
            </div>
          </div>

          <div className="service-detail-dependencies">
            <div>
              <h4>
                <ArrowDownLeft size={15} />
                Depends on
              </h4>

              {incoming.length ? (
                incoming.map((dependency, index) => {
                  const provider = services.find(
                    (service) => service.id === dependency.from
                  );

                  return (
                    <p key={`${dependency.from}-${index}`}>
                      {provider?.name ?? dependency.from}
                      <small>{dependency.type}</small>
                    </p>
                  );
                })
              ) : (
                <p className="service-no-dependencies">
                  No incoming dependencies
                </p>
              )}
            </div>

            <div>
              <h4>
                <ArrowUpRight size={15} />
                Supports
              </h4>

              {outgoing.length ? (
                outgoing.map((dependency, index) => {
                  const dependent = services.find(
                    (service) => service.id === dependency.to
                  );

                  return (
                    <p key={`${dependency.to}-${index}`}>
                      {dependent?.name ?? dependency.to}
                      <small>{dependency.type}</small>
                    </p>
                  );
                })
              ) : (
                <p className="service-no-dependencies">
                  No outgoing dependencies
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="services-info-note">
        <Activity size={17} />
        <p>
          Service inventory, criticality and recovery estimates are loaded
          from the OutageMap Java API. Dependency relationships currently
          use the configured project dependency model.
        </p>
      </div>
    </div>
  );
}

export default Services;
