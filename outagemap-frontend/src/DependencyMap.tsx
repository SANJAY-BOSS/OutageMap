
import { useEffect, useState } from 'react';
import {
  Network,
  Server,
  Database,
  CreditCard,
  ShieldCheck,
  Package,
  Mail,
  Bell,
  Sparkles,
  ArrowRight,
  X,
} from 'lucide-react';
import './DependencyMap.css';

type DependencyType = 'REQUIRED' | 'ALTERNATIVE' | 'OPTIONAL';

interface Service {
  id: string;
  name: string;
  criticality: number;
  description: string;
  recoveryMinutes: number;
  x: number;
  y: number;
}

interface Dependency {
  from: string;
  to: string;
  type: DependencyType;
  strength: number;
  group?: string;
}

interface ApiService {
  serviceId: string;
  name: string;
  criticality: number;
  description?: string;
  recoveryMinutes?: number;
}

interface ApiDependency {
  provider: {
    serviceId: string;
  };
  dependent: {
    serviceId: string;
  };
  type: DependencyType;
  weight: number;
  dependencyGroup?: string | null;
}

const API_BASE_URL = 'http://localhost:8080';

const servicePositions: Record<string, { x: number; y: number }> = {
  S1: { x: 100, y: 100 },
  S4: { x: 100, y: 250 },
  S5: { x: 100, y: 400 },
  S7: { x: 100, y: 550 },
  S8: { x: 420, y: 550 },
  S9: { x: 420, y: 400 },
  S6: { x: 420, y: 250 },
  S3: { x: 720, y: 250 },
  S10: { x: 720, y: 450 },
  S2: { x: 1000, y: 100 },
};

const typeColors: Record<DependencyType, string> = {
  REQUIRED: '#3b82f6',
  ALTERNATIVE: '#a855f7',
  OPTIONAL: '#f59e0b',
};

function getArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (response && typeof response === 'object') {
    const data = response as Record<string, unknown>;

    for (const key of ['value', 'content', 'data', 'items']) {
      if (Array.isArray(data[key])) {
        return data[key] as T[];
      }
    }
  }

  return [];
}

function ServiceIcon({ id }: { id: string }) {
  const iconProps = { size: 20 };

  switch (id) {
    case 'S1':
      return <ShieldCheck {...iconProps} />;
    case 'S2':
      return <Server {...iconProps} />;
    case 'S3':
      return <Network {...iconProps} />;
    case 'S4':
    case 'S5':
      return <Database {...iconProps} />;
    case 'S6':
      return <Package {...iconProps} />;
    case 'S7':
      return <CreditCard {...iconProps} />;
    case 'S8':
      return <Sparkles {...iconProps} />;
    case 'S9':
      return <Mail {...iconProps} />;
    case 'S10':
      return <Bell {...iconProps} />;
    default:
      return <Server {...iconProps} />;
  }
}

function DependencyMap() {
  const [services, setServices] = useState<Service[]>([]);
  const [dependencies, setDependencies] = useState<Dependency[]>([]);
  const [filter, setFilter] = useState<'ALL' | DependencyType>('ALL');
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDependencyData() {
      try {
        setLoading(true);
        setError('');

        const [serviceResponse, dependencyResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/api/v1/services`),
          fetch(`${API_BASE_URL}/api/v1/dependencies`),
        ]);

        if (!serviceResponse.ok) {
          throw new Error(
            `Services API returned status ${serviceResponse.status}`,
          );
        }

        if (!dependencyResponse.ok) {
          throw new Error(
            `Dependencies API returned status ${dependencyResponse.status}`,
          );
        }

        const serviceJson: unknown = await serviceResponse.json();
        const dependencyJson: unknown = await dependencyResponse.json();

        const apiServices = getArray<ApiService>(serviceJson);
        const apiDependencies = getArray<ApiDependency>(dependencyJson);

        const mappedServices: Service[] = apiServices.map((item, index) => {
          const id = String(item.serviceId);
          const position = servicePositions[id] ?? {
            x: 100 + (index % 4) * 300,
            y: 100 + Math.floor(index / 4) * 150,
          };

          return {
            id,
            name: item.name,
            criticality: Number(item.criticality ?? 0),
            description: item.description ?? 'No description available.',
            recoveryMinutes: Number(item.recoveryMinutes ?? 0),
            x: position.x,
            y: position.y,
          };
        });

        const mappedDependencies: Dependency[] = apiDependencies.map(
          (item) => ({
            // Provider is the source of the arrow.
            from: String(item.provider.serviceId),

            // Dependent is the destination of the arrow.
            to: String(item.dependent.serviceId),

            type: item.type,
            strength: Number(item.weight ?? 0),
            group: item.dependencyGroup ?? undefined,
          }),
        );

        if (!cancelled) {
          setServices(mappedServices);
          setDependencies(mappedDependencies);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load dependency information.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDependencyData();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredDependencies = dependencies.filter(
    (dependency) =>
      filter === 'ALL' || dependency.type === filter,
  );

  const selected = services.find(
    (service) => service.id === selectedService,
  );

  const relatedDependencies = dependencies.filter(
    (dependency) =>
      dependency.from === selectedService ||
      dependency.to === selectedService,
  );

  // Dependencies where the selected service is the dependent.
  const incoming = relatedDependencies.filter(
    (dependency) => dependency.to === selectedService,
  );

  // Dependencies where the selected service is the provider.
  const outgoing = relatedDependencies.filter(
    (dependency) => dependency.from === selectedService,
  );

  if (loading) {
    return (
      <div className="dependency-page">
        <div className="dependency-heading">
          <div>
            <div className="dependency-eyebrow">
              <Network size={15} />
              INFRASTRUCTURE TOPOLOGY
            </div>
            <h1>Dependency Map</h1>
            <p>Loading service relationships from the backend...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dependency-page">
        <div className="dependency-heading">
          <div>
            <div className="dependency-eyebrow">
              <Network size={15} />
              INFRASTRUCTURE TOPOLOGY
            </div>
            <h1>Dependency Map</h1>
            <p>Explore service relationships and infrastructure dependencies.</p>
          </div>
        </div>

        <div className="dependency-note">
          <span>!</span>
          <p>
            Could not load dependency data: {error}. Make sure the Spring Boot
            backend is running at {API_BASE_URL}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dependency-page">
      <div className="dependency-heading">
        <div>
          <div className="dependency-eyebrow">
            <Network size={15} />
            INFRASTRUCTURE TOPOLOGY
          </div>
          <h1>Dependency Map</h1>
          <p>
            Explore service relationships and understand infrastructure
            dependencies.
          </p>
        </div>

        <div className="dependency-count">
          <Network size={17} />
          {services.length} Services
        </div>
      </div>

      <div className="dependency-stats">
        <div className="dependency-stat">
          <span>Total Services</span>
          <strong>{services.length}</strong>
        </div>

        <div className="dependency-stat">
          <span>Total Dependencies</span>
          <strong>{dependencies.length}</strong>
        </div>

        <div className="dependency-stat">
          <span>Required</span>
          <strong className="blue-text">
            {dependencies.filter((d) => d.type === 'REQUIRED').length}
          </strong>
        </div>

        <div className="dependency-stat">
          <span>Alternative</span>
          <strong className="purple-text">
            {dependencies.filter((d) => d.type === 'ALTERNATIVE').length}
          </strong>
        </div>
      </div>

      <div className="dependency-panel">
        <div className="dependency-toolbar">
          <div>
            <h3>Service Topology</h3>
            <p>Provider → Dependent service</p>
          </div>

          <div className="dependency-filters">
            {(['ALL', 'REQUIRED', 'ALTERNATIVE', 'OPTIONAL'] as const).map(
              (type) => (
                <button
                  key={type}
                  className={filter === type ? 'filter-active' : ''}
                  onClick={() => setFilter(type)}
                >
                  {type === 'ALL' ? 'All types' : type}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="graph-legend">
          <span>
            <i className="legend-line required-line" />
            Required
          </span>
          <span>
            <i className="legend-line alternative-line" />
            Alternative
          </span>
          <span>
            <i className="legend-line optional-line" />
            Optional
          </span>
        </div>

        <div className="dependency-graph-scroll">
          <svg
            className="dependency-graph"
            viewBox="0 0 1170 680"
            role="img"
            aria-label="Service dependency graph"
          >
            <defs>
              <marker
                id="arrow-required"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0 0 L8 4 L0 8" fill="#3b82f6" />
              </marker>

              <marker
                id="arrow-alternative"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0 0 L8 4 L0 8" fill="#a855f7" />
              </marker>

              <marker
                id="arrow-optional"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0 0 L8 4 L0 8" fill="#f59e0b" />
              </marker>
            </defs>

            <text x="100" y="28" className="graph-column-label">
              PROVIDERS
            </text>
            <text x="420" y="28" className="graph-column-label">
              SUPPORT SERVICES
            </text>
            <text x="720" y="28" className="graph-column-label">
              CORE SERVICES
            </text>
            <text x="1000" y="28" className="graph-column-label">
              CUSTOMER
            </text>

            {filteredDependencies.map((dependency, index) => {
              const source = services.find(
                (service) => service.id === dependency.from,
              );

              const target = services.find(
                (service) => service.id === dependency.to,
              );

              if (!source || !target) {
                return null;
              }

              const startX = source.x + 80;
              const startY = source.y + 35;
              const endX = target.x;
              const endY = target.y + 35;
              const middleX = (startX + endX) / 2;

              const color = typeColors[dependency.type];
              const marker = `url(#arrow-${dependency.type.toLowerCase()})`;

              return (
                <g key={`${dependency.from}-${dependency.to}-${index}`}>
                  <path
                    d={`M ${startX} ${startY} C ${middleX} ${startY}, ${middleX} ${endY}, ${endX - 5} ${endY}`}
                    fill="none"
                    stroke={color}
                    strokeWidth="2.5"
                    strokeDasharray={
                      dependency.type === 'OPTIONAL' ? '7 6' : 'none'
                    }
                    markerEnd={marker}
                    opacity="0.85"
                  />
                </g>
              );
            })}

            {services.map((service) => {
              const isSelected = selectedService === service.id;

              return (
                <g
                  key={service.id}
                  className={`graph-node ${isSelected ? 'node-selected' : ''}`}
                  transform={`translate(${service.x}, ${service.y})`}
                  onClick={() =>
                    setSelectedService(
                      selectedService === service.id ? null : service.id,
                    )
                  }
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${service.name}`}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedService(
                        selectedService === service.id ? null : service.id,
                      );
                    }
                  }}
                >
                  <rect
                    width="160"
                    height="70"
                    rx="10"
                    className="node-background"
                  />

                  <circle
                    cx="22"
                    cy="35"
                    r="16"
                    className="node-icon-bg"
                  />

                  <text x="22" y="39" className="node-icon-text">
                    {service.id.replace('S', '')}
                  </text>

                  <text x="45" y="29" className="node-name">
                    {service.name.length > 16
                      ? `${service.name.slice(0, 15)}…`
                      : service.name}
                  </text>

                  <text x="45" y="47" className="node-id">
                    {service.id} · Criticality {service.criticality}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="graph-hint">
          <span>ⓘ</span>
          Select any service node to view its dependency details.
        </div>
      </div>

      {selected && (
        <div className="service-detail-panel">
          <div className="detail-heading">
            <div className="detail-service-icon">
              <ServiceIcon id={selected.id} />
            </div>

            <div className="detail-title">
              <h3>{selected.name}</h3>
              <span>
                {selected.id} · Criticality {selected.criticality}
              </span>
            </div>

            <button
              className="detail-close"
              onClick={() => setSelectedService(null)}
              aria-label="Close service details"
            >
              <X size={19} />
            </button>
          </div>

          <p className="detail-description">{selected.description}</p>

          <div className="detail-columns">
            <div>
              <h4>Depends on</h4>

              {incoming.length ? (
                incoming.map((dependency) => {
                  const provider = services.find(
                    (service) => service.id === dependency.from,
                  );

                  if (!provider) return null;

                  return (
                    <div className="detail-dependency" key={provider.id}>
                      <span>{provider.name}</span>
                      <small style={{ color: typeColors[dependency.type] }}>
                        {dependency.type}
                      </small>
                    </div>
                  );
                })
              ) : (
                <p className="no-dependency">No incoming dependencies</p>
              )}
            </div>

            <div>
              <h4>Supports</h4>

              {outgoing.length ? (
                outgoing.map((dependency) => {
                  const dependent = services.find(
                    (service) => service.id === dependency.to,
                  );

                  if (!dependent) return null;

                  return (
                    <div className="detail-dependency" key={dependent.id}>
                      <span>{dependent.name}</span>
                      <small style={{ color: typeColors[dependency.type] }}>
                        {dependency.type}
                      </small>
                    </div>
                  );
                })
              ) : (
                <p className="no-dependency">No outgoing dependencies</p>
              )}
            </div>
          </div>

          <div className="detail-footer">
            <span>Dependency strength</span>
            <strong>
              {relatedDependencies.length
                ? `${Math.round(
                    (relatedDependencies.reduce(
                      (total, dependency) => total + dependency.strength,
                      0,
                    ) /
                      relatedDependencies.length) *
                      100,
                  )}% average`
                : 'No relationships'}
            </strong>
          </div>
        </div>
      )}

      <div className="dependency-note">
        <ArrowRight size={17} />
        <p>
          Arrows indicate the direction of dependency: the service at the
          arrow's start provides a capability to the service at its end.
        </p>
      </div>
    </div>
  );
}

export default DependencyMap;
