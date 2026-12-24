import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

import {
  Activity,
  LayoutDashboard,
  Network,
  Server,
  Workflow,
  PlayCircle,
  RefreshCw,
  Bell,
  Search,
  CheckCircle2,
  ArrowUpRight,
  Menu,
  AlertCircle,
  History,
} from 'lucide-react';

import DependencyMap from './DependencyMap';
import Services from './Services';
import Workflows from './Workflows';
import Simulation from './Simulation';
import RecoveryPlan from './RecoveryPlan';
import SimulationHistory from './SimulationHistory';

import './App.css';

const API_BASE = 'http://localhost:8080';

type Service = {
  serviceId: string;
  name: string;
  description?: string;
  criticality: number;
  recoveryMinutes: number;
};

type BusinessWorkflow = {
  workflowId: string;
  name: string;
  description?: string;
  priority: number;
  status: string;
};

type HealthResponse = {
  application: string;
  version: string;
  status: string;
};

type Dependency = {
  id?: number;
  provider: {
    serviceId: string;
  };
  dependent: {
    serviceId: string;
  };
  type: 'REQUIRED' | 'ALTERNATIVE' | 'OPTIONAL';
  weight: number;
};

type ApiCollection<T> = {
  value?: T[];
  content?: T[];
  Count?: number;
  count?: number;
};

const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Dependency Map', icon: Network },
  { name: 'Services', icon: Server },
  { name: 'Workflows', icon: Workflow },
  { name: 'Simulation', icon: PlayCircle },
  { name: 'Recovery Plan', icon: RefreshCw },
  { name: 'Simulation History', icon: History },
];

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

  return [];
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [services, setServices] = useState<Service[]>([]);
  const [workflows, setWorkflows] = useState<BusinessWorkflow[]>([]);
  const [dependencies, setDependencies] = useState<Dependency[]>([]);

  const [backendOnline, setBackendOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setDashboardError('');

    const results = await Promise.allSettled([
      axios.get<HealthResponse>(`${API_BASE}/api/health`),

      axios.get<Service[] | ApiCollection<Service>>(
        `${API_BASE}/api/v1/services`,
      ),

      axios.get<BusinessWorkflow[] | ApiCollection<BusinessWorkflow>>(
        `${API_BASE}/api/v1/workflows`,
      ),

      axios.get<Dependency[] | ApiCollection<Dependency>>(
        `${API_BASE}/api/v1/dependencies`,
      ),
    ]);

    const errors: string[] = [];

    if (results[0].status === 'fulfilled') {
      const health = results[0].value.data;

      setBackendOnline(
        health.status?.toLowerCase() === 'running',
      );

      if (health.status?.toLowerCase() !== 'running') {
        errors.push(
          'Backend health check did not report running status.',
        );
      }
    } else {
      setBackendOnline(false);
      errors.push('Backend health endpoint could not be reached.');
    }

    if (results[1].status === 'fulfilled') {
      setServices(getCollection(results[1].value.data));
    } else {
      errors.push('Could not load registered services.');
      setServices([]);
    }

    if (results[2].status === 'fulfilled') {
      setWorkflows(getCollection(results[2].value.data));
    } else {
      errors.push('Could not load business workflows.');
      setWorkflows([]);
    }

    if (results[3].status === 'fulfilled') {
      setDependencies(getCollection(results[3].value.data));
    } else {
      errors.push('Could not load service dependencies.');
      setDependencies([]);
    }

    if (errors.length > 0) {
      setDashboardError(errors.join(' '));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const readyWorkflows = workflows.filter(
    (workflow) =>
      workflow.status?.toUpperCase() === 'READY',
  );

  const criticalServices = [...services]
    .sort((a, b) => b.criticality - a.criticality)
    .slice(0, 5);

  const highCriticalityCount = services.filter(
    (service) => service.criticality >= 85,
  ).length;

  const mediumCriticalityCount = services.filter(
    (service) =>
      service.criticality >= 50 &&
      service.criticality < 85,
  ).length;

  const lowCriticalityCount = services.filter(
    (service) => service.criticality < 50,
  ).length;

  return (
    <div className="app-container">
      <aside
        className={`sidebar ${
          sidebarOpen ? 'sidebar-open' : ''
        }`}
      >
        <div className="brand">
          <div className="brand-icon">
            <Activity size={25} />
          </div>

          <div>
            <h2>OutageMap</h2>
            <span>RESILIENCE PLATFORM</span>
          </div>
        </div>

        <div className="nav-label">MAIN MENU</div>

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? 'active' : ''
                }`}
                onClick={() => {
                  setActivePage(item.name);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />

                <span>{item.name}</span>

                {activePage === item.name && (
                  <span className="active-indicator" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-indicator">
            <span
              className="online-dot"
              style={{
                background: backendOnline
                  ? '#22c55e'
                  : '#ef4444',
              }}
            />

            <div>
              <strong>Backend connection</strong>
              <small>
                {backendOnline ? 'Connected' : 'Disconnected'}
              </small>
            </div>
          </div>

          <p>OUTAGEMAP v1.0</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            <span>Workspace</span>
            <span>/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <div className="environment">
              <span
                className="online-dot"
                style={{
                  background: backendOnline
                    ? '#22c55e'
                    : '#ef4444',
                }}
              />

              {backendOnline
                ? 'Backend connected'
                : 'Backend disconnected'}
            </div>

            <button
              className="icon-button"
              aria-label="Search"
            >
              <Search size={19} />
            </button>

            <button
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
            </button>

            <div className="avatar">OM</div>
          </div>
        </header>

        <div className="page-content">
          {activePage === 'Dashboard' && (
            <>
              <section className="welcome-section">
                <div>
                  <div className="eyebrow">
                    <Activity size={15} />
                    SYSTEM OVERVIEW
                  </div>

                  <h1>Infrastructure Dashboard</h1>

                  <p>
                    Monitor registered services, dependencies and
                    business continuity from one place.
                  </p>
                </div>

                <button
                  className="refresh-button"
                  onClick={() => void loadDashboardData()}
                  disabled={loading}
                >
                  <RefreshCw
                    size={16}
                    className={
                      loading ? 'dashboard-refreshing' : ''
                    }
                  />

                  {loading ? 'Loading...' : 'Refresh'}
                </button>
              </section>

              {dashboardError && (
                <div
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
                  role="alert"
                >
                  <AlertCircle size={17} />
                  {dashboardError}
                </div>
              )}

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total Services</span>

                    <div className="stat-icon blue">
                      <Server size={20} />
                    </div>
                  </div>

                  <h2>{loading ? '—' : services.length}</h2>

                  <div className="stat-description">
                    <span className="positive">
                      {loading ? 'Loading' : 'Registered'}
                    </span>
                    <span>Infrastructure services</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Active Workflows</span>

                    <div className="stat-icon purple">
                      <Workflow size={20} />
                    </div>
                  </div>

                  <h2>
                    {loading ? '—' : readyWorkflows.length}
                  </h2>

                  <div className="stat-description">
                    <span className="positive">
                      {loading
                        ? 'Loading'
                        : `${readyWorkflows.length} ready`}
                    </span>
                    <span>Business workflows</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Dependencies</span>

                    <div className="stat-icon orange">
                      <Network size={20} />
                    </div>
                  </div>

                  <h2>
                    {loading ? '—' : dependencies.length}
                  </h2>

                  <div className="stat-description">
                    <span>Configured relationships</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Business Impact</span>

                    <div className="stat-icon green">
                      <Activity size={20} />
                    </div>
                  </div>

                  <h2>0.0</h2>

                  <div className="stat-description">
                    <span className="positive">
                      No active result
                    </span>
                    <span>Baseline · Run a simulation</span>
                  </div>
                </div>
              </section>

              <section className="dashboard-grid">
                <div className="panel services-panel">
                  <div className="panel-header">
                    <div>
                      <h3>Critical Services</h3>
                      <p>
                        Highest-criticality registered services
                      </p>
                    </div>

                    <button
                      className="text-button"
                      onClick={() => setActivePage('Services')}
                    >
                      View all <ArrowUpRight size={15} />
                    </button>
                  </div>

                  <div className="service-list">
                    {loading ? (
                      <p>Loading services...</p>
                    ) : criticalServices.length === 0 ? (
                      <p>No service data available.</p>
                    ) : (
                      criticalServices.map((service) => (
                        <div
                          className="service-row"
                          key={service.serviceId}
                        >
                          <div className="service-symbol">
                            <Server size={17} />
                          </div>

                          <div className="service-info">
                            <strong>{service.name}</strong>

                            <span>
                              {service.serviceId} · Criticality{' '}
                              {service.criticality}
                            </span>
                          </div>

                          <div className="service-status">
                            <span className="status-dot" />
                            Registered
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="panel workflow-panel">
                  <div className="panel-header">
                    <div>
                      <h3>Business Workflows</h3>
                      <p>Registered business operations</p>
                    </div>

                    <button
                      className="text-button"
                      onClick={() => setActivePage('Workflows')}
                    >
                      View all <ArrowUpRight size={15} />
                    </button>
                  </div>

                  <div className="workflow-list">
                    {loading ? (
                      <p>Loading workflows...</p>
                    ) : workflows.length === 0 ? (
                      <p>No workflow data available.</p>
                    ) : (
                      workflows.map((workflow) => (
                        <div
                          className="workflow-row"
                          key={workflow.workflowId}
                        >
                          <div className="workflow-info">
                            <strong>{workflow.name}</strong>
                            <span>
                              Priority: {workflow.priority}
                            </span>
                          </div>

                          <span
                            className={
                              workflow.status?.toUpperCase() ===
                              'READY'
                                ? 'ready-badge'
                                : 'health-badge'
                            }
                          >
                            {workflow.status?.toUpperCase() ===
                              'READY' && (
                              <CheckCircle2 size={13} />
                            )}

                            {workflow.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>

              <section className="bottom-grid">
                <div className="panel health-panel">
                  <div className="panel-header">
                    <div>
                      <h3>System Health</h3>
                      <p>
                        Backend connectivity and registered data
                      </p>
                    </div>

                    <span
                      className={
                        backendOnline
                          ? 'health-badge'
                          : 'error-badge'
                      }
                    >
                      {backendOnline ? 'Connected' : 'Offline'}
                    </span>
                  </div>

                  <div className="health-content">
                    <div className="health-circle">
                      {backendOnline ? (
                        <CheckCircle2 size={34} />
                      ) : (
                        <AlertCircle size={34} />
                      )}

                      <strong>
                        {backendOnline ? 'ONLINE' : 'OFFLINE'}
                      </strong>

                      <span>Java API</span>
                    </div>

                    <div className="health-details">
                      <div>
                        <span
                          className="status-dot"
                          style={{
                            background: services.length
                              ? '#22c55e'
                              : '#f59e0b',
                          }}
                        />

                        {services.length} services loaded
                      </div>

                      <div>
                        <span
                          className="status-dot"
                          style={{
                            background: workflows.length
                              ? '#22c55e'
                              : '#f59e0b',
                          }}
                        />

                        {readyWorkflows.length} workflows ready
                      </div>

                      <div>
                        <span
                          className="status-dot"
                          style={{
                            background: dependencies.length
                              ? '#22c55e'
                              : '#f59e0b',
                          }}
                        />

                        {dependencies.length} configured dependencies
                      </div>
                    </div>
                  </div>
                </div>

                <div className="panel activity-panel">
                  <div className="panel-header">
                    <div>
                      <h3>Recent Activity</h3>
                      <p>Current application information</p>
                    </div>
                  </div>

                  <div className="activity-item">
                    <div className="activity-icon green">
                      <CheckCircle2 size={17} />
                    </div>

                    <div>
                      <strong>Backend health checked</strong>

                      <span>
                        {backendOnline
                          ? 'Java backend is responding'
                          : 'Java backend is not responding'}
                      </span>
                    </div>
                  </div>

                  <div className="activity-item">
                    <div className="activity-icon blue">
                      <Server size={17} />
                    </div>

                    <div>
                      <strong>Service inventory loaded</strong>
                      <span>
                        {services.length} registered services
                      </span>
                    </div>
                  </div>

                  <div className="activity-item">
                    <div className="activity-icon orange">
                      <Workflow size={17} />
                    </div>

                    <div>
                      <strong>Workflow inventory loaded</strong>
                      <span>
                        {workflows.length} registered workflows
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <section
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 12,
                  marginTop: 16,
                }}
              >
                <div
                  className="panel"
                  style={{ flex: 1, minWidth: 180 }}
                >
                  <h3>Service Criticality Summary</h3>

                  <p>
                    Calculated from registered service criticality
                    values.
                  </p>

                  <div className="health-details">
                    <div>
                      <span className="status-dot" />
                      High criticality (85+):{' '}
                      {highCriticalityCount}
                    </div>

                    <div>
                      <span
                        className="status-dot"
                        style={{ background: '#f59e0b' }}
                      />
                      Medium criticality (50–84):{' '}
                      {mediumCriticalityCount}
                    </div>

                    <div>
                      <span
                        className="status-dot"
                        style={{ background: '#64748b' }}
                      />
                      Low criticality (below 50):{' '}
                      {lowCriticalityCount}
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {activePage === 'Dependency Map' && (
            <DependencyMap />
          )}

          {activePage === 'Services' && <Services />}

          {activePage === 'Workflows' && <Workflows />}

          {activePage === 'Simulation' && <Simulation />}

          {activePage === 'Recovery Plan' && <RecoveryPlan />}

          {activePage === 'Simulation History' && (
            <SimulationHistory />
          )}

          <footer className="footer">
            OutageMap © 2026 · Infrastructure Resilience &
            Dependency Analysis
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;