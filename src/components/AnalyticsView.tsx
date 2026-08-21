import React, { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Doughnut, Bar, Radar } from 'react-chartjs-2';
import { api } from '../lib/api';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  PieChart,
  ShieldCheck,
  TrendingUp,
  Zap,
} from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
);

export const AnalyticsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [overviewData, setOverviewData] = useState<any>(null);
  const [infraData, setInfraData] = useState<any>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [overview, infra] = await Promise.all([
          api.getAnalyticsOverview(),
          api.getInfrastructureAnalytics(),
        ]);
        setOverviewData(overview);
        setInfraData(infra);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading || !overviewData) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 font-mono text-sm space-x-3">
        <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
        <span>CALIBRATING URBAN ANALYTICS TELEMETRY...</span>
      </div>
    );
  }

  // 1. 7-Day Trend Chart Data
  const trendLabels = overviewData.last7Days.map((d: any) => d.day);
  const lineChartData = {
    labels: trendLabels,
    datasets: [
      {
        label: 'Issues Reported',
        data: overviewData.last7Days.map((d: any) => d.reported),
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        tension: 0.35,
        fill: true,
      },
      {
        label: 'Issues Resolved',
        data: overviewData.last7Days.map((d: any) => d.resolved),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.35,
        fill: true,
      },
      {
        label: 'AI Predictive Early Warnings',
        data: overviewData.last7Days.map((d: any) => d.aiPredicted),
        borderColor: '#06b6d4',
        backgroundColor: 'rgba(6, 182, 212, 0.1)',
        tension: 0.35,
        fill: true,
      },
    ],
  };

  // 2. Category Distribution Doughnut
  const categoryLabels = Object.keys(overviewData.categoryDistribution || {});
  const categoryValues = Object.values(overviewData.categoryDistribution || {});
  const doughnutData = {
    labels: categoryLabels,
    datasets: [
      {
        data: categoryValues,
        backgroundColor: [
          '#ef4444',
          '#3b82f6',
          '#06b6d4',
          '#10b981',
          '#f59e0b',
          '#6366f1',
          '#64748b',
        ],
        borderWidth: 1,
        borderColor: '#020617',
      },
    ],
  };

  // 3. Response Efficiency Bar Chart
  const responseEfficiency = [
    { dept: 'Roads & Highways', avg: 14.2, target: 18 },
    { dept: 'Storm Drainage', avg: 8.5, target: 12 },
    { dept: 'Water Supply', avg: 6.1, target: 8 },
    { dept: 'Solid Waste', avg: 4.3, target: 6 },
    { dept: 'Traffic Signals', avg: 3.2, target: 4 },
    { dept: 'Streetlighting', avg: 12.0, target: 24 },
  ];

  const barData = {
    labels: responseEfficiency.map(r => r.dept),
    datasets: [
      {
        label: 'Actual Resolution Hours',
        data: responseEfficiency.map(r => r.avg),
        backgroundColor: '#06b6d4',
        borderRadius: 4,
      },
      {
        label: 'Target SLA Hours',
        data: responseEfficiency.map(r => r.target),
        backgroundColor: '#1e293b',
        borderRadius: 4,
      },
    ],
  };

  const chartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#94a3b8',
          font: { family: 'Plus Jakarta Sans', size: 11 },
        },
      },
      tooltip: {
        backgroundColor: '#020617',
        titleColor: '#f8fafc',
        bodyColor: '#cbd5e1',
        borderColor: '#1e293b',
        borderWidth: 1,
      },
    },
    scales: {
      x: {
        ticks: { color: '#64748b', font: { size: 10 } },
        grid: { color: '#1e293b' },
      },
      y: {
        ticks: { color: '#64748b', font: { size: 10 } },
        grid: { color: '#1e293b' },
      },
    },
  };

  return (
    <div className="space-y-4 max-w-[1720px] mx-auto pb-12">
      {/* Header */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center">
            <span className="w-1 h-4 bg-cyan-500 rounded-full inline-block mr-2" />
            <h1 className="text-lg md:text-xl font-bold text-white tracking-tight">
              Smart City Analytics & SLA Performance
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Historical municipal resolution rates, automated AI early warnings, and domain performance breakdown
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
            Computed: Just now
          </span>
        </div>
      </div>

      {/* Grid: 2 Charts Top, 2 Charts Bottom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 7-Day Resolution & Prediction Trend */}
        <div className="lg:col-span-8 bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold text-slate-200 uppercase font-mono flex items-center">
              <span className="w-1 h-3 bg-cyan-500 mr-2" />
              7-Day Incident Velocity & AI Prediction Velocity
            </h3>
            <span className="text-[10px] text-slate-500 font-mono">Live Sync</span>
          </div>
          <div className="h-64 w-full">
            <Line data={lineChartData} options={chartOptions} />
          </div>
        </div>

        {/* Category Breakdown Doughnut */}
        <div className="lg:col-span-4 bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold text-slate-200 uppercase font-mono flex items-center">
              <span className="w-1 h-3 bg-amber-500 mr-2" />
              Issue Volume by Sector
            </h3>
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            <Doughnut
              data={doughnutData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: { color: '#94a3b8', font: { size: 10 } },
                  },
                },
              }}
            />
          </div>
        </div>

        {/* SLA Performance Bar Chart */}
        <div className="lg:col-span-12 bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold text-slate-200 uppercase font-mono flex items-center">
              <span className="w-1 h-3 bg-green-500 mr-2" />
              Department SLA Efficiency: Actual vs Target Resolution Hours
            </h3>
            <span className="text-[10px] text-green-400 font-mono">94% Compliant</span>
          </div>
          <div className="h-56 w-full">
            <Bar data={barData} options={chartOptions} />
          </div>
        </div>
      </div>
    </div>
  );
};
