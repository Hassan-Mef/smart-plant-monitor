
import { useEffect, useState } from "react";
import {
  Leaf, LayoutDashboard, Sprout, Droplets, Thermometer,
  Wind, Wifi, WifiOff, Bell, Search, Menu, ChevronDown,
  ArrowUpRight, ArrowDownRight, Activity, Clock3,
  Sun, CheckCircle2, AlertTriangle, RefreshCw
} from "lucide-react";

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";

// API configuration
const API_URL = "http://localhost:5000/api";

// Demo chart data until actual sensor history is available
const demoHistory = [
  { time: "08:00", moisture: 72, temperature: 24 },
  { time: "09:00", moisture: 70, temperature: 25 },
  { time: "10:00", moisture: 68, temperature: 26 },
  { time: "11:00", moisture: 65, temperature: 27 },
  { time: "12:00", moisture: 63, temperature: 29 },
  { time: "13:00", moisture: 61, temperature: 30 },
  { time: "14:00", moisture: 65, temperature: 28 },
  { time: "15:00", moisture: 64, temperature: 27 },
  { time: "16:00", moisture: 62, temperature: 26 },
  { time: "17:00", moisture: 60, temperature: 25 },
];

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><Leaf size={23} /></div>
        <div>
          <h2>verdant<span>.</span></h2>
          <p>SMART GARDEN</p>
        </div>
      </div>

      <div className="sidebar-label">WORKSPACE</div>

      <nav className="sidebar-nav">
        <a className="nav-item active" href="#overview">
          <LayoutDashboard size={19} />
          <span>Overview</span>
        </a>
        <a className="nav-item" href="#plants">
          <Sprout size={19} />
          <span>My Plant</span>
        </a>
        <a className="nav-item" href="#analytics">
          <Activity size={19} />
          <span>Analytics</span>
        </a>
      </nav>

      <div className="sidebar-bottom">
        <div className="plant-tip">
          <div className="tip-icon"><Sun size={18} /></div>
          <p className="tip-title">A little plant tip</p>
          <p className="tip-text">
            Consistent soil moisture helps your plant grow healthy and strong.
          </p>
        </div>

        <div className="profile">
          <div className="avatar">H</div>
          <div>
            <p className="profile-name">Plant Owner</p>
            <p className="profile-role">Personal garden</p>
          </div>
          <ChevronDown size={16} />
        </div>
      </div>
    </aside>
  );
}

function StatCard({ title, value, unit, subtitle, icon: Icon, color, trend }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <div className={`stat-icon ${color}`}>
          <Icon size={21} />
        </div>
        <span className="stat-menu">•••</span>
      </div>

      <p className="stat-title">{title}</p>

      <div className="stat-value">
        {value}<span>{unit}</span>
      </div>

      <div className="stat-footer">
        <span className={`trend ${trend === "down" ? "trend-down" : ""}`}>
          {trend === "down"
            ? <ArrowDownRight size={14} />
            : <ArrowUpRight size={14} />}
          {subtitle}
        </span>
        <span className="stat-live">LIVE</span>
      </div>
    </div>
  );
}

function ChartPanel({ data }) {
  return (
    <section className="panel chart-panel" id="analytics">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">ENVIRONMENTAL INSIGHTS</p>
          <h3>Sensor activity</h3>
          <p className="panel-subtitle">
            Monitor your plant's environment throughout the day.
          </p>
        </div>

        <button className="period-button">
          Today <ChevronDown size={15} />
        </button>
      </div>

      <div className="chart-legend">
        <span><i className="legend-dot moisture-dot"></i> Soil moisture</span>
        <span><i className="legend-dot temperature-dot"></i> Temperature (°C)</span>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 10, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="moistureGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3D8B65" stopOpacity={0.24} />
                <stop offset="95%" stopColor="#3D8B65" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="temperatureGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E5A45B" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#E5A45B" stopOpacity={0.01} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="4 5" vertical={false} stroke="#EAEFE9" />

            <XAxis
              dataKey="time"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#91A095", fontSize: 11 }}
              dy={10}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#91A095", fontSize: 11 }}
            />

            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #E8EDE7",
                boxShadow: "0 8px 24px rgba(20,50,30,0.08)",
                fontSize: 12
              }}
            />

            <Area
              type="monotone"
              dataKey="moisture"
              name="Soil moisture"
              stroke="#38845C"
              strokeWidth={2.5}
              fill="url(#moistureGradient)"
              dot={false}
              activeDot={{ r: 5, fill: "#38845C" }}
            />

            <Area
              type="monotone"
              dataKey="temperature"
              name="Temperature"
              stroke="#E5A45B"
              strokeWidth={2.5}
              fill="url(#temperatureGradient)"
              dot={false}
              activeDot={{ r: 5, fill: "#E5A45B" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-note">
        <Activity size={15} />
        <span>Sample historical data — hardware integration pending.</span>
      </div>
    </section>
  );
}

function PlantStatus({ moisture, temperature, humidity }) {
  const needsWater = moisture < 30;

  return (
    <section className="panel plant-panel" id="plants">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">YOUR GREEN COMPANION</p>
          <h3>Plant health</h3>
        </div>
        <Sprout size={22} className="plant-heading-icon" />
      </div>

      <div className="plant-illustration">
        <div className="plant-circle">
          <span>🌱</span>
        </div>
      </div>

      <div className="plant-name">
        <h4>My Little Plant</h4>
        <p>Indoor · Monitoring active</p>
      </div>

      <div className={`health-status ${needsWater ? "needs-water" : ""}`}>
        {needsWater
          ? <AlertTriangle size={16} />
          : <CheckCircle2 size={16} />}
        {needsWater ? "Needs watering" : "Looking healthy"}
      </div>

      <div className="plant-details">
        <div>
          <span>Soil condition</span>
          <strong>{needsWater ? "Dry" : "Moist"}</strong>
        </div>
        <div>
          <span>Temperature</span>
          <strong>{temperature}°C</strong>
        </div>
        <div>
          <span>Humidity</span>
          <strong>{humidity}%</strong>
        </div>
      </div>
    </section>
  );
}

function App() {
  const [readings, setReadings] = useState({
    soilMoisture: 65,
    temperature: 28,
    humidity: 55,
    timestamp: new Date().toISOString()
  });

  const [history, setHistory] = useState(demoHistory);
  const [connected, setConnected] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [loading, setLoading] = useState(false);

  // Fetch latest readings from Express backend
  async function fetchReadings() {
    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/readings/latest`);

      if (!response.ok) throw new Error("API unavailable");

      const data = await response.json();

      setReadings(data);
      setConnected(true);
      setLastUpdated(new Date());
    } catch (error) {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }

  // Fetch historical readings
  async function fetchHistory() {
    try {
      const response = await fetch(`${API_URL}/readings/history`);

      if (!response.ok) return;

      const data = await response.json();

      if (data.length > 1) {
        setHistory(data.map((item, index) => ({
          time: new Date(item.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          }),
          moisture: item.soilMoisture,
          temperature: item.temperature
        })));
      }
    } catch (error) {
      // Keep demo chart data when backend is unavailable
    }
  }

  useEffect(() => {
    fetchReadings();
    fetchHistory();

    const interval = setInterval(() => {
      fetchReadings();
      fetchHistory();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const timeText = lastUpdated.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="mobile-brand">
            <Leaf size={22} /> verdant.
          </div>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>Overview</strong>
          </div>

          <div className="topbar-actions">
            <div className="connection-pill">
              <span className={`connection-dot ${connected ? "online" : ""}`}></span>
              {connected ? "API Connected" : "Demo Mode"}
            </div>
            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
              <span className="notification-dot"></span>
            </button>
            <div className="top-avatar">H</div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-section">
            <div>
              <p className="welcome-date">YOUR PERSONAL GARDEN DASHBOARD</p>
              <h1>Good day, <span>Plant Parent.</span> <span className="wave">✳</span></h1>
              <p className="welcome-description">
                Here's what's happening with your little green friend today.
              </p>
            </div>

            <button className="refresh-button" onClick={() => {
              fetchReadings();
              fetchHistory();
            }}>
              <RefreshCw size={16} className={loading ? "spin" : ""} />
              Refresh
            </button>
          </section>

          <section className="sensor-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">LIVE MONITORING</p>
                <h2>Environment overview</h2>
              </div>
              <div className="updated-label">
                <Clock3 size={14} /> Updated at {timeText}
              </div>
            </div>

            <div className="stats-grid">
              <StatCard
                title="Soil moisture"
                value={readings.soilMoisture}
                unit="%"
                subtitle="Current reading"
                icon={Droplets}
                color="green"
              />

              <StatCard
                title="Temperature"
                value={readings.temperature}
                unit="°C"
                subtitle="Current reading"
                icon={Thermometer}
                color="orange"
              />

              <StatCard
                title="Air humidity"
                value={readings.humidity}
                unit="%"
                subtitle="Current reading"
                icon={Wind}
                color="blue"
              />
            </div>
          </section>

          <section className="dashboard-grid">
            <ChartPanel data={history} />
            <PlantStatus
              moisture={readings.soilMoisture}
              temperature={readings.temperature}
              humidity={readings.humidity}
            />
          </section>

          <section className="device-banner">
            <div className="device-icon">
              {connected ? <Wifi size={21} /> : <WifiOff size={21} />}
            </div>
            <div className="device-info">
              <strong>ESP32 Sensor Unit</strong>
              <span>
                {connected
                  ? "Backend is reachable. Waiting for live hardware readings."
                  : "Backend unavailable. Showing sample dashboard data."}
              </span>
            </div>
            <div className="device-status">
              <span className={`connection-dot ${connected ? "online" : ""}`}></span>
              {connected ? "API Online" : "Demo"}
            </div>
          </section>

          <footer className="footer">
            <span>© 2026 Verdant Smart Garden</span>
            <span>Grown with care <Leaf size={13} /></span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
