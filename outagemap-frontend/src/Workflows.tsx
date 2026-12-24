
import { useEffect, useMemo, useState } from 'react';
import {
  Workflow,
  Search,
  X,
  CheckCircle2,
  Server,
  ShieldCheck,
  Database,
  Package,
  CreditCard,
  Bell,
  Sparkles,
  ArrowRight,
  Target,
  Activity,
  RefreshCw,
} from 'lucide-react';
import './Workflows.css';

const API_URL = 'http://localhost:8080/api/v1';

type WorkflowService = {
  serviceId: string;
  weight: number;
};

type BusinessWorkflow = {
  id: string;
  name: string;
  priority: number;
  status: string;
  description: string;
  services: WorkflowService[];
};

const serviceNames: Record<string, string> = {
  S1: 'Authentication',
  S2: 'Customer Portal',
  S3: 'Order API',
  S4: 'Primary Database',
  S5: 'Backup Database',
  S6: 'Inventory Service',
  S7: 'Payment Gateway',
  S8: 'Recommendation Engine',
  S9: 'Email Provider',
  S10: 'Notification Service',
};

function getArray(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.value)) return data.value;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

function normalizeWorkflow(item: any): BusinessWorkflow {
  return {
    id: String(item.workflowId ?? item.id ?? ''),
    name: item.name ?? 'Unnamed workflow',
    priority: Number(item.priority ?? 0),
    status: String(item.status ?? 'UNKNOWN').toUpperCase(),
    description: item.description ?? 'No description available.',
    services: [],
  };
}

function normalizeWorkflowServices(data: any): WorkflowService[] {
  return getArray(data)
    .map((item: any) => {
      const serviceId =
        item.serviceId ??
        item.service_id ??
        item.service?.serviceId ??
        item.service?.id ??
        item.workflowService?.serviceId;

      const rawWeight =
        item.weight ??
        item.contribution ??
        item.serviceWeight ??
        item.workflowService?.weight ??
        0;

      return {
        serviceId: String(serviceId ?? ''),
        weight: Number(rawWeight),
      };
    })
    .filter((item) => item.serviceId !== '');
}

function WorkflowServiceIcon({ id }: { id: string }) {
  const props = { size: 17 };

  switch (id) {
    case 'S1':
      return <ShieldCheck {...props} />;
    case 'S2':
      return <Server {...props} />;
    case 'S3':
      return <Workflow {...props} />;
    case 'S4':
    case 'S5':
      return <Database {...props} />;
    case 'S6':
      return <Package {...props} />;
    case 'S7':
      return <CreditCard {...props} />;
    case 'S8':
      return <Sparkles {...props} />;
    case 'S10':
      return <Bell {...props} />;
    default:
      return <Server {...props} />;
  }
}

function Workflows() {
  const [workflows, setWorkflows] = useState<BusinessWorkflow[]>([]);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadWorkflows = async () => {
    setRefreshing(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/workflows`);

      if (!response.ok) {
        throw new Error(`Workflow request failed (${response.status})`);
      }

      const data = await response.json();
      const loadedWorkflows = getArray(data).map(normalizeWorkflow);

      const workflowsWithServices = await Promise.all(
        loadedWorkflows.map(async (workflow) => {
          try {
            const serviceResponse = await fetch(
              `${API_URL}/workflows/${encodeURIComponent(workflow.id)}/services`
            );

            if (!serviceResponse.ok) {
              return workflow;
            }

            const serviceData = await serviceResponse.json();

            return {
              ...workflow,
              services: normalizeWorkflowServices(serviceData),
            };
          } catch {
            return workflow;
          }
        })
      );

      setWorkflows(workflowsWithServices);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load workflows from the Java backend.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadWorkflows();
  }, []);

  const filteredWorkflows = useMemo(() => {
    return workflows.filter((workflow) => {
      const matchesSearch =
        workflow.name.toLowerCase().includes(search.toLowerCase()) ||
        workflow.id.toLowerCase().includes(search.toLowerCase());

      const matchesPriority =
        priorityFilter === 'ALL' ||
        (priorityFilter === 'HIGH' && workflow.priority >= 80) ||
        (priorityFilter === 'MEDIUM' &&
          workflow.priority >= 40 &&
          workflow.priority < 80) ||
        (priorityFilter === 'LOW' && workflow.priority < 40);

      return matchesSearch && matchesPriority;
    });
  }, [workflows, search, priorityFilter]);

  const selectedWorkflow = workflows.find(
    (workflow) => workflow.id === selectedId
  );

  const uniqueServicesUsed = new Set(
    workflows.flatMap((workflow) =>
      workflow.services.map((service) => service.serviceId)
    )
  ).size;

  const priorityLabel = (priority: number) => {
    if (priority >= 80) return 'High';
    if (priority >= 40) return 'Medium';
    return 'Low';
  };

  const getServiceName = (id: string) => serviceNames[id] ?? id;

  return (
    <div className="workflows-page">
      <section className="workflows-heading">
        <div>
          <div className="workflows-eyebrow">
            <Workflow size={15} />
            BUSINESS OPERATIONS
          </div>

          <h1>Workflows</h1>

          <p>
            Explore business workflows and understand which infrastructure
            services support each operation.
          </p>
        </div>

        <div className="workflows-total">
          <Workflow size={17} />
          {workflows.length} Registered Workflows
        </div>
      </section>

      <section className="workflow-summary">
        <div className="workflow-summary-card">
          <span>Total Workflows</span>
          <strong>{workflows.length}</strong>
          <small>Registered business operations</small>
        </div>

        <div className="workflow-summary-card">
          <span>Ready Workflows</span>
          <strong className="workflow-green">
            {workflows.filter((w) => w.status === 'READY').length}
          </strong>
          <small>Configured and ready</small>
        </div>

        <div className="workflow-summary-card">
          <span>High Priority</span>
          <strong className="workflow-red">
            {workflows.filter((w) => w.priority >= 80).length}
          </strong>
          <small>Priority 80 and above</small>
        </div>

        <div className="workflow-summary-card">
          <span>Services Used</span>
          <strong className="workflow-blue">{uniqueServicesUsed}</strong>
          <small>Unique supporting services</small>
        </div>
      </section>

      <section className="workflows-table-panel">
        <div className="workflows-table-heading">
          <div>
            <h3>Registered Business Workflows</h3>
            <p>Live workflow information from the Java backend</p>
          </div>

          <span className="workflows-count">
            Showing {filteredWorkflows.length} of {workflows.length}
          </span>
        </div>

        <div className="workflows-controls">
          <div className="workflows-search">
            <Search size={17} />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search workflow name or ID..."
              aria-label="Search workflows"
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
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            aria-label="Filter by priority"
          >
            <option value="ALL">All priority levels</option>
            <option value="HIGH">High priority</option>
            <option value="MEDIUM">Medium priority</option>
            <option value="LOW">Low priority</option>
          </select>

          <button
            type="button"
            className="workflow-details-button"
            onClick={loadWorkflows}
            disabled={refreshing}
          >
            <RefreshCw size={14} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {loading && (
          <div className="workflow-empty">
            Loading workflows from Java backend...
          </div>
        )}

        {!loading && error && (
          <div className="workflow-empty">
            <p>{error}</p>
            <p>Check that the Java backend is running on port 8080.</p>
            <button
              type="button"
              className="workflow-details-button"
              onClick={loadWorkflows}
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="workflows-table-scroll">
            <table className="workflows-table">
              <thead>
                <tr>
                  <th>Workflow</th>
                  <th>ID</th>
                  <th>Priority</th>
                  <th>Priority Level</th>
                  <th>Status</th>
                  <th>Services Used</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>
                {filteredWorkflows.map((workflow) => (
                  <tr key={workflow.id}>
                    <td>
                      <div className="workflow-table-name">
                        <div className="workflow-table-icon">
                          <Workflow size={18} />
                        </div>
                        <strong>{workflow.name}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="workflow-id-badge">
                        {workflow.id}
                      </span>
                    </td>

                    <td>
                      <div className="workflow-priority-cell">
                        <strong>{workflow.priority}</strong>
                        <div className="workflow-priority-track">
                          <div
                            className={`workflow-priority-fill ${priorityLabel(
                              workflow.priority
                            ).toLowerCase()}`}
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, workflow.priority)
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`workflow-priority-badge ${priorityLabel(
                          workflow.priority
                        ).toLowerCase()}`}
                      >
                        {priorityLabel(workflow.priority)}
                      </span>
                    </td>

                    <td>
                      <span className="workflow-ready-badge">
                        <CheckCircle2 size={13} />
                        {workflow.status}
                      </span>
                    </td>

                    <td>
                      <span className="workflow-service-count">
                        <Server size={14} />
                        {workflow.services.length} services
                      </span>
                    </td>

                    <td>
                      <button
                        className="workflow-details-button"
                        onClick={() =>
                          setSelectedId(
                            selectedId === workflow.id ? null : workflow.id
                          )
                        }
                      >
                        View details
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredWorkflows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="workflow-empty">
                      No workflows match your search or filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedWorkflow && (
        <section className="workflow-detail-card">
          <div className="workflow-detail-header">
            <div className="workflow-detail-icon">
              <Workflow size={21} />
            </div>

            <div>
              <h3>{selectedWorkflow.name}</h3>
              <span>
                {selectedWorkflow.id} · Priority {selectedWorkflow.priority}
              </span>
            </div>

            <button
              className="workflow-detail-close"
              onClick={() => setSelectedId(null)}
              aria-label="Close workflow details"
            >
              <X size={19} />
            </button>
          </div>

          <p className="workflow-detail-description">
            {selectedWorkflow.description}
          </p>

          <div className="workflow-detail-metrics">
            <div>
              <span>Priority</span>
              <strong>{selectedWorkflow.priority}/100</strong>
            </div>

            <div>
              <span>Status</span>
              <strong className="workflow-green">
                {selectedWorkflow.status}
              </strong>
            </div>

            <div>
              <span>Supporting services</span>
              <strong>{selectedWorkflow.services.length}</strong>
            </div>
          </div>

          <div className="workflow-services-heading">
            <div>
              <h4>Supporting Services</h4>
              <p>Service contribution weights for this workflow</p>
            </div>

            <span>
              <Target size={15} />
              Total weight:{' '}
              {Math.round(
                selectedWorkflow.services.reduce(
                  (total, item) => total + item.weight,
                  0
                ) * 100
              )}%
            </span>
          </div>

          <div className="workflow-service-list">
            {selectedWorkflow.services.length > 0 ? (
              selectedWorkflow.services.map((item) => (
                <div className="workflow-service-item" key={item.serviceId}>
                  <div className="workflow-service-icon">
                    <WorkflowServiceIcon id={item.serviceId} />
                  </div>

                  <div className="workflow-service-info">
                    <strong>{getServiceName(item.serviceId)}</strong>
                    <span>{item.serviceId}</span>
                  </div>

                  <div className="workflow-weight">
                    <div className="workflow-weight-track">
                      <div
                        className="workflow-weight-fill"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, item.weight * 100)
                          )}%`,
                        }}
                      />
                    </div>
                    <strong>{Math.round(item.weight * 100)}%</strong>
                  </div>
                </div>
              ))
            ) : (
              <p className="workflow-empty">
                No supporting service details were returned by the backend.
              </p>
            )}
          </div>

          <div className="workflow-detail-note">
            <Activity size={16} />
            <span>
              These weights represent the configured contribution of each
              service to this business workflow.
            </span>
          </div>
        </section>
      )}

      <div className="workflows-info-note">
        <ArrowRight size={17} />
        <p>
          Workflow inventory is loaded from the OutageMap Java backend.
          Supporting service details are retrieved from the workflow services
          API.
        </p>
      </div>
    </div>
  );
}

export default Workflows;
