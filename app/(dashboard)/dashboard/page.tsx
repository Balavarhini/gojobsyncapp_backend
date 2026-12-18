'use client';

import { useAuth } from '@/context/AuthContext';
import {
  MONTHLY_PLACEMENT_DATA,
  REQUIREMENT_STATUS_DATA,
  TOP_SKILLS_DATA,
} from '@/lib/mock-data';
import {
  Building2,
  Briefcase,
  Users,
  Calendar,
  Award,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  User,
  ChevronRight,
  Search,
  CheckCircle2,
  Layers,
  ArrowRight
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getWorkspaceDefaultRoute } from '@/lib/crmHierarchy';
import Link from 'next/link';

interface DashboardData {
  stats: Record<string, number>;
  recentActivities: any[];
}

const DEMAND_CARDS = [
  {
    label: 'Active Corporate Clients',
    key: 'totalClients',
    subtext: 'Companies who registered & posted requirements',
    icon: <Building2 size={22} />,
    gradient: 'from-blue-600 to-cyan-600',
    iconBg: 'bg-blue-500/10 text-blue-600 border-blue-200/50',
    change: 'Live Employers',
    up: true,
    href: '/clients?source=posted',
    viewLabel: 'View Active Clients',
  },
  {
    label: 'Active Job Requirements',
    key: 'activeRequirements',
    subtext: '56 live requirements across 18 hiring companies',
    icon: <Briefcase size={22} />,
    gradient: 'from-indigo-600 to-blue-600',
    iconBg: 'bg-indigo-500/10 text-indigo-600 border-indigo-200/50',
    change: '18 Companies',
    up: true,
    href: '/requirements',
    viewLabel: 'View 56 Requirements',
  },
  {
    label: 'Open Vacancies to Fill',
    key: 'openPositions',
    subtext: 'Total candidate headcount across 56 active jobs',
    icon: <TrendingUp size={22} />,
    gradient: 'from-cyan-600 to-teal-600',
    iconBg: 'bg-cyan-500/10 text-cyan-600 border-cyan-200/50',
    change: 'Total Headcount',
    up: true,
    href: '/requirements',
    viewLabel: 'View 582 Vacancies',
  },
];

const TALENT_CARDS = [
  {
    label: 'Indexed Candidate Pool',
    key: 'totalCandidates',
    subtext: 'Available for screening & company matching',
    icon: <Users size={22} />,
    gradient: 'from-emerald-600 to-green-600',
    iconBg: 'bg-emerald-500/10 text-emerald-600 border-emerald-200/50',
    change: '+24% indexed',
    up: true,
    href: '/candidates',
    viewLabel: 'View Candidate Database',
  },
  {
    label: 'Scheduled Interviews',
    key: 'scheduledInterviews',
    subtext: 'Technical and HR interview rounds',
    icon: <Calendar size={22} />,
    gradient: 'from-amber-600 to-orange-600',
    iconBg: 'bg-amber-500/10 text-amber-600 border-amber-200/50',
    change: 'In progress',
    up: true,
    href: '/interviews',
    viewLabel: 'View Scheduled Interviews',
  },
  {
    label: 'Placements & Offers',
    key: 'placements',
    subtext: 'Candidates successfully hired & onboarded',
    icon: <Award size={22} />,
    gradient: 'from-pink-600 to-rose-600',
    iconBg: 'bg-pink-500/10 text-pink-600 border-pink-200/50',
    change: 'Completed',
    up: true,
    href: '/placements',
    viewLabel: 'View Placements & Offers',
  },
];

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  client: <Building2 size={15} />,
  requirement: <Briefcase size={15} />,
  candidate: <User size={15} />,
  interview: <Calendar size={15} />,
  placement: <Award size={15} />,
};

const ACTIVITY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  client: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  requirement: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  candidate: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  interview: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  placement: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAllActivities, setShowAllActivities] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Only redirect non-admin employees to their dedicated workspace
    if (
      user &&
      user.role !== 'super_admin' &&
      user.role !== 'admin' &&
      user.email?.toLowerCase() !== 'thejobsyncit@gmail.com'
    ) {
      const crmTarget = getWorkspaceDefaultRoute(user.role, user.designation);
      if (crmTarget && crmTarget !== '/dashboard') {
        router.replace(crmTarget);
        return;
      }
    }
  }, [user, router]);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await fetch('/api/dashboard');
        if (res.ok) {
          setData(await res.json());
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  if (!user) return null;

  const totalCandidatesCount = data?.stats?.totalCandidates || 0;
  const activeRequirementsCount = data?.stats?.activeRequirements || 0;
  const openPositionsCount = data?.stats?.openPositions || 0;
  const scheduledInterviewsCount = data?.stats?.scheduledInterviews || 0;
  const placementsCount = data?.stats?.placements || 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Executive Command Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/70 backdrop-blur-md p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Welcome back, {user.name.split(' ')[0]} 👋
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              <Award size={12} className="text-blue-500" />
              Executive Overview
            </span>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            Real-time recruitment operations, corporate client demand, and candidate fulfillment metrics.
          </p>
        </div>

        {/* Live System Indicator & Quick Actions */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50/90 text-emerald-800 text-xs font-semibold border border-emerald-200/70">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>Live Data Sync Active</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white/50 rounded-2xl border border-slate-200/70">
          <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 text-sm font-medium mt-4">Loading operational analytics...</p>
        </div>
      ) : (
        <>
          {/* SECTION 1: Corporate Demand & Client Accounts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Corporate Demand & Client Accounts
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">Demand side metrics</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {DEMAND_CARDS.map((card) => {
                const value = data?.stats?.[card.key] ?? 0;
                return (
                  <Link
                    key={card.key}
                    href={card.href}
                    className="group relative bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-blue-500 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${card.iconBg} group-hover:scale-105 transition-transform`}>
                          {card.icon}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <ArrowUpRight size={13} />
                          {card.change}
                        </span>
                      </div>

                      <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                        {value.toLocaleString()}
                      </div>
                      <div className="text-sm font-bold text-slate-700 mt-1">
                        {card.label}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {card.subtext}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600 group-hover:text-blue-700">
                      <span>{card.viewLabel}</span>
                      <div className="inline-flex items-center gap-1">
                        <span className="text-[11px]">Open list</span>
                        <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* SECTION 2: Talent Pool & Recruitment Fulfillment */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Talent Sourcing & Candidate Fulfillment
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">Supply & Placement metrics</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {TALENT_CARDS.map((card) => {
                const value = data?.stats?.[card.key] ?? 0;
                return (
                  <Link
                    key={card.key}
                    href={card.href}
                    className="group relative bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-emerald-500 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${card.iconBg} group-hover:scale-105 transition-transform`}>
                          {card.icon}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 size={13} />
                          {card.change}
                        </span>
                      </div>

                      <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                        {value.toLocaleString()}
                      </div>
                      <div className="text-sm font-bold text-slate-700 mt-1">
                        {card.label}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {card.subtext}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-600 group-hover:text-emerald-700">
                      <span>{card.viewLabel}</span>
                      <div className="inline-flex items-center gap-1">
                        <span className="text-[11px]">Open list</span>
                        <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* VISUAL HIRING WORKFLOW PIPELINE (Better Understanding banner) */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl shadow-sm border border-slate-800">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <Layers size={16} className="text-cyan-400" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-300">
                    Recruitment Fulfillment Pipeline
                  </h3>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  How candidate volume flows from sourcing into client placement
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
                <span>Active Demand:</span>
                <span className="text-cyan-400 font-extrabold">{openPositionsCount} Positions</span>
              </div>
            </div>

            {/* Pipeline Stage Tracker */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Step 1 */}
              <Link
                href="/candidates"
                className="bg-white/5 hover:bg-white/10 transition-all border border-white/10 hover:border-cyan-400/50 rounded-xl p-4 flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300 mb-1">
                    <span>STAGE 1</span>
                    <span className="text-[10px] bg-cyan-500/20 px-1.5 py-0.5 rounded text-cyan-200">100% Sourced</span>
                  </div>
                  <div className="text-xl font-black text-white">
                    {totalCandidatesCount.toLocaleString()}
                  </div>
                  <div className="text-xs font-semibold text-slate-200 mt-0.5">Candidate Pool</div>
                  <p className="text-[11px] text-slate-400 mt-1">Registered & imported candidates in CRM</p>
                </div>
                <div className="mt-3 text-[10px] text-cyan-300 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  <span>View candidates</span>
                  <ArrowRight size={11} />
                </div>
              </Link>

              {/* Step 2 */}
              <Link
                href="/requirements"
                className="bg-white/5 hover:bg-white/10 transition-all border border-white/10 hover:border-indigo-400/50 rounded-xl p-4 flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-indigo-300 mb-1">
                    <span>STAGE 2</span>
                    <span className="text-[10px] bg-indigo-500/20 px-1.5 py-0.5 rounded text-indigo-200">{activeRequirementsCount} Orders</span>
                  </div>
                  <div className="text-xl font-black text-white">
                    {openPositionsCount.toLocaleString()}
                  </div>
                  <div className="text-xs font-semibold text-slate-200 mt-0.5">Open Vacancies</div>
                  <p className="text-[11px] text-slate-400 mt-1">Positions required across corporate hiring clients</p>
                </div>
                <div className="mt-3 text-[10px] text-indigo-300 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  <span>View requirements</span>
                  <ArrowRight size={11} />
                </div>
              </Link>

              {/* Step 3 */}
              <Link
                href="/interviews"
                className="bg-white/5 hover:bg-white/10 transition-all border border-white/10 hover:border-amber-400/50 rounded-xl p-4 flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-300 mb-1">
                    <span>STAGE 3</span>
                    <span className="text-[10px] bg-amber-500/20 px-1.5 py-0.5 rounded text-amber-200">Screening</span>
                  </div>
                  <div className="text-xl font-black text-white">
                    {scheduledInterviewsCount.toLocaleString()}
                  </div>
                  <div className="text-xs font-semibold text-slate-200 mt-0.5">Interviews Scheduled</div>
                  <p className="text-[11px] text-slate-400 mt-1">Candidate screening and client rounds</p>
                </div>
                <div className="mt-3 text-[10px] text-amber-300 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  <span>View interviews</span>
                  <ArrowRight size={11} />
                </div>
              </Link>

              {/* Step 4 */}
              <Link
                href="/placements"
                className="bg-white/5 hover:bg-white/10 transition-all border border-white/10 hover:border-emerald-400/50 rounded-xl p-4 flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-emerald-300 mb-1">
                    <span>STAGE 4</span>
                    <span className="text-[10px] bg-emerald-500/20 px-1.5 py-0.5 rounded text-emerald-200">Goal</span>
                  </div>
                  <div className="text-xl font-black text-white">
                    {placementsCount.toLocaleString()}
                  </div>
                  <div className="text-xs font-semibold text-slate-200 mt-0.5">Successful Placements</div>
                  <p className="text-[11px] text-slate-400 mt-1">Offers accepted and candidate joining</p>
                </div>
                <div className="mt-3 text-[10px] text-emerald-300 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  <span>View placements</span>
                  <ArrowRight size={11} />
                </div>
              </Link>
            </div>
          </div>

          {/* SECTION 3: Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Recruitment Trends */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Recruitment & Placement Trends</h3>
                  <p className="text-xs text-slate-400">Monthly interview vs placement progression</p>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                    <span>Placements</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span>Interviews</span>
                  </div>
                </div>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={MONTHLY_PLACEMENT_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorPlacements" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorInterviews" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '0.75rem',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        fontSize: '0.75rem',
                      }}
                    />
                    <Area type="monotone" dataKey="interviews" stroke="#10b981" fill="url(#colorInterviews)" strokeWidth={2.5} />
                    <Area type="monotone" dataKey="placements" stroke="#2563eb" fill="url(#colorPlacements)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Requirement Status Distribution */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Requirement Status Distribution</h3>
                    <p className="text-xs text-slate-400">Current status breakdown across all job orders</p>
                  </div>
                  <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                    56 Orders
                  </span>
                </div>

                <div className="h-56 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={REQUIREMENT_STATUS_DATA}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {REQUIREMENT_STATUS_DATA.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '0.75rem',
                          fontSize: '0.75rem',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center Label */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                    <div className="text-2xl font-black text-slate-900">
                      {REQUIREMENT_STATUS_DATA.reduce((acc, curr) => acc + curr.value, 0)}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Orders</div>
                  </div>
                </div>
              </div>

              {/* Legends with breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-100">
                {REQUIREMENT_STATUS_DATA.map((item) => (
                  <div key={item.name} className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-700 truncate">{item.name}</div>
                      <div className="text-[10px] text-slate-400 font-semibold">{item.value} reqs</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* SECTION 4: Skills Demand & Recent Operational Feed */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Top Skills Demand */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Top Candidate Skills in Demand</h3>
                  <p className="text-xs text-slate-400">Most requested tech & domain requirements</p>
                </div>
                <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                  Market Trend
                </span>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={TOP_SKILLS_DATA} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis dataKey="name" type="category" width={85} stroke="#64748b" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '0.75rem',
                        fontSize: '0.75rem',
                      }}
                    />
                    <Bar dataKey="demand" radius={[0, 6, 6, 0]} barSize={18}>
                      {TOP_SKILLS_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={`hsl(215, 85%, ${50 + index * 6}%)`} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Activities Feed */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Recent Operational Activities</h3>
                    <p className="text-xs text-slate-400">Live recruitment updates across team</p>
                  </div>
                  <button
                    onClick={() => setShowAllActivities(true)}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg transition-colors"
                  >
                    View All
                  </button>
                </div>

                <div className="space-y-3">
                  {(data?.recentActivities || []).length > 0 ? (
                    data!.recentActivities.slice(0, 5).map((activity: any, i: number) => {
                      const colorConfig = ACTIVITY_COLORS[activity.type] || {
                        bg: 'bg-slate-50',
                        text: 'text-slate-700',
                        border: 'border-slate-200',
                      };
                      return (
                        <div
                          key={activity.id ? `${activity.id}-${i}` : i}
                          className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50/80 transition-colors border border-transparent hover:border-slate-100"
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${colorConfig.bg} ${colorConfig.text} ${colorConfig.border}`}>
                            {ACTIVITY_ICONS[activity.type] || <Clock size={14} />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-800 truncate">
                                {activity.action}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium shrink-0">
                                {new Date(activity.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {activity.description}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs font-medium">
                      No recent recruitment activities recorded yet
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 text-center">
                <span className="text-[11px] text-slate-400">
                  Showing latest 5 entries • Real-time database sync
                </span>
              </div>
            </div>
          </div>

          {/* Modal for All Activities */}
          {showAllActivities && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full max-h-[85vh] flex flex-col animate-scale-in">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">All Recent Activities</h3>
                  <button
                    onClick={() => setShowAllActivities(false)}
                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>
                <div className="p-4 overflow-y-auto space-y-3 flex-1">
                  {(data?.recentActivities || []).map((activity: any, i: number) => {
                    const colorConfig = ACTIVITY_COLORS[activity.type] || {
                      bg: 'bg-slate-50',
                      text: 'text-slate-700',
                      border: 'border-slate-200',
                    };
                    return (
                      <div key={activity.id ? `${activity.id}-${i}` : i} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${colorConfig.bg} ${colorConfig.text} ${colorConfig.border}`}>
                          {ACTIVITY_ICONS[activity.type] || <Clock size={14} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800">{activity.action}</span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(activity.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{activity.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
