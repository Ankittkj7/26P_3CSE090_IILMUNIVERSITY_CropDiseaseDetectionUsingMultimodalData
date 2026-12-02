
import { useEffect, useMemo, useState } from "react";

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type SystemUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at?: string | null;
};

type AdminStats = {
  total_users: number;
  total_admins: number;
  normal_users: number;
  predictions: number;
  disease_classes: number;
  test_accuracy: number;
  macro_f1: number;
};

type AdminPrediction = {
  id: number;
  user_id?: number;
  user_name?: string;
  disease?: string;
  predicted_disease?: string;
  confidence?: number;
  severity?: string;
  created_at?: string;
  image_url?: string;
};

type DiseaseAnalytics = {
  disease?: string;
  disease_name?: string;
  count?: number;
  total?: number;
};

type AdminDashboardProps = {
  user: AdminUser;
  token: string;
  onLogout: () => void;
};

type Section =
  | "overview"
  | "users"
  | "predictions"
  | "analytics"
  | "activity"
  | "settings";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const navItems: {
  id: Section;
  label: string;
  icon: string;
  group: string;
}[] = [
  { id: "overview", label: "Overview", icon: "◉", group: "MAIN MENU" },
  { id: "users", label: "User Management", icon: "♙", group: "MAIN MENU" },
  { id: "predictions", label: "Predictions", icon: "▣", group: "MAIN MENU" },
  { id: "analytics", label: "Analytics", icon: "▥", group: "INSIGHTS" },
  { id: "activity", label: "Activity Logs", icon: "◷", group: "INSIGHTS" },
  { id: "settings", label: "Settings", icon: "⚙", group: "SYSTEM" },
];

const getPercentage = (value?: number) => {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return "—";
  }

  const normalized = Number(value) <= 1 ? Number(value) * 100 : Number(value);
  return `${normalized.toFixed(2)}%`;
};

const getConfidence = (value?: number) => {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return "—";
  }

  const normalized = Number(value) <= 1 ? Number(value) * 100 : Number(value);
  return `${normalized.toFixed(2)}%`;
};

const getDate = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getDiseaseName = (item: AdminPrediction) =>
  item.disease || item.predicted_disease || "Unknown disease";

function AdminIcon({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      {children}
    </span>
  );
}

function StatCard({
  label,
  value,
  icon,
  detail,
  accent = "green",
}: {
  label: string;
  value: string | number;
  icon: string;
  detail: string;
  accent?: string;
}) {
  const accents: Record<string, string> = {
    green: "bg-emerald-400/10 text-emerald-300",
    blue: "bg-sky-400/10 text-sky-300",
    purple: "bg-violet-400/10 text-violet-300",
    amber: "bg-amber-400/10 text-amber-300",
  };

  return (
    <div className="group rounded-2xl border border-white/[0.07] bg-[#10271f] p-5 transition duration-300 hover:-translate-y-1 hover:border-emerald-400/30 hover:bg-[#143126]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-[#91a99c]">{label}</p>
          <h3 className="mt-3 text-3xl font-semibold tracking-tight text-white">
            {value}
          </h3>
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${
            accents[accent] || accents.green
          }`}
        >
          {icon}
        </div>
      </div>
      <p className="mt-4 text-xs text-[#789487]">{detail}</p>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/10 text-2xl text-emerald-300">
        ○
      </div>
      <p className="text-sm text-[#91a99c]">{message}</p>
    </div>
  );
}

export default function AdminDashboard({
  user,
  token,
  onLogout,
}: AdminDashboardProps) {
  const [section, setSection] = useState<Section>("overview");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [predictions, setPredictions] = useState<AdminPrediction[]>([]);
  const [analytics, setAnalytics] = useState<DiseaseAnalytics[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    }),
    [token]
  );

  const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        ...headers,
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || `Request failed (${response.status})`);
    }

    if (response.status === 204) return null;
    return response.json();
  };

  const fetchStats = async () => {
    const data = await apiRequest("/api/admin/stats");
    setStats(data);
  };

  const fetchUsers = async () => {
    const data = await apiRequest("/api/admin/users");
    setUsers(Array.isArray(data) ? data : data?.users || []);
  };

  const fetchPredictions = async () => {
    const data = await apiRequest("/api/admin/predictions");
    setPredictions(Array.isArray(data) ? data : data?.predictions || []);
  };

  const fetchAnalytics = async () => {
    const data = await apiRequest("/api/admin/analytics");
    setAnalytics(
      Array.isArray(data)
        ? data
        : data?.diseases || data?.analytics || []
    );
  };

  const refreshCurrentData = async () => {
    setLoading(true);
    setError("");

    try {
      await fetchStats();

      if (section === "overview") {
        await Promise.all([fetchUsers(), fetchPredictions()]);
      } else if (section === "users") {
        await fetchUsers();
      } else if (section === "predictions" || section === "activity") {
        await fetchPredictions();
      } else if (section === "analytics") {
        await Promise.all([fetchAnalytics(), fetchPredictions()]);
      }

      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshCurrentData();
  }, [section, token]);

  const updateUserRole = async (id: number, role: string) => {
    try {
      await apiRequest(`/api/admin/users/${id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });

      setUsers((current) =>
        current.map((item) => (item.id === id ? { ...item, role } : item))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not update user role.");
    }
  };

  const deleteUser = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this user?"
    );

    if (!confirmed) return;

    try {
      await apiRequest(`/api/admin/users/${id}`, {
        method: "DELETE",
      });

      setUsers((current) => current.filter((item) => item.id !== id));
      if (stats) {
        setStats({
          ...stats,
          total_users: Math.max(0, stats.total_users - 1),
        });
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not delete user.");
    }
  };

  const filteredUsers = users.filter((item) => {
    const value = search.toLowerCase();
    return (
      item.name?.toLowerCase().includes(value) ||
      item.email?.toLowerCase().includes(value) ||
      item.role?.toLowerCase().includes(value)
    );
  });

  const filteredPredictions = predictions.filter((item) => {
    const value = search.toLowerCase();
    return (
      getDiseaseName(item).toLowerCase().includes(value) ||
      item.user_name?.toLowerCase().includes(value)
    );
  });

  const pageTitle =
    navItems.find((item) => item.id === section)?.label || "Overview";

  const groupedAnalytics = analytics.map((item) => ({
    name: item.disease || item.disease_name || "Unknown",
    count: Number(item.count ?? item.total ?? 0),
  }));

  const maxAnalytics = Math.max(
    1,
    ...groupedAnalytics.map((item) => item.count)
  );

  return (
    <div className="min-h-screen bg-[#091b15] text-white">
      <div className="flex min-h-screen">
        {sidebarOpen && (
          <button
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-white/[0.07] bg-[#0c2119] transition-transform duration-300 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-[82px] items-center gap-3 border-b border-white/[0.07] px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-xl text-[#092117]">
              🌿
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                AgroFusion<span className="text-emerald-400">AI</span>
              </h1>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#779789]">
                Admin Console
              </p>
            </div>
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.18em] text-[#638174]">
              MAIN MENU
            </p>

            {navItems
              .filter((item) => item.group === "MAIN MENU")
              .map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                    section === item.id
                      ? "bg-emerald-400 text-[#092117] shadow-lg shadow-emerald-950/20"
                      : "text-[#9bb4a7] hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <span className="w-5 text-center text-lg">{item.icon}</span>
                  <span className="font-semibold">{item.label}</span>
                  {section === item.id && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#092117]" />
                  )}
                </button>
              ))}
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.18em] text-[#638174]">
              INSIGHTS
            </p>

            {navItems
              .filter((item) => item.group === "INSIGHTS")
              .map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                    section === item.id
                      ? "bg-emerald-400 text-[#092117]"
                      : "text-[#9bb4a7] hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <span className="w-5 text-center text-lg">{item.icon}</span>
                  <span className="font-semibold">{item.label}</span>
                </button>
              ))}
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.18em] text-[#638174]">
              SYSTEM
            </p>

            <button
              onClick={() => {
                setSection("settings");
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                section === "settings"
                  ? "bg-emerald-400 text-[#092117]"
                  : "text-[#9bb4a7] hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <span className="w-5 text-center text-lg">⚙</span>
              <span className="font-semibold">Settings</span>
            </button>
          </div>

          <div className="mt-auto p-4">
            <div className="rounded-2xl border border-emerald-400/15 bg-[#112c21] p-4">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                <span className="text-xs font-semibold text-emerald-300">
                  System operational
                </span>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-[#86a394]">
                AgroFusionAI services are ready. Monitor predictions and user
                activity from this console.
              </p>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/15 font-bold text-emerald-300">
                {user.name?.charAt(0)?.toUpperCase() || "A"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {user.name}
                </p>
                <p className="text-[10px] text-[#789487]">Administrator</p>
              </div>
              <button
                onClick={onLogout}
                title="Logout"
                className="rounded-lg p-2 text-[#91a99c] transition hover:bg-red-400/10 hover:text-red-300"
              >
                ↪
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[82px] items-center justify-between border-b border-white/[0.07] bg-[#091b15]/90 px-5 backdrop-blur-xl md:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-white/10 p-2 text-[#a4b9ae] lg:hidden"
              >
                ☰
              </button>
              <div>
                <p className="text-xs text-[#789487]">AgroFusionAI / Admin</p>
                <h2 className="mt-1 text-lg font-bold text-white">
                  {pageTitle}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-[#c3d4ca]">
                  Welcome back, {user.name?.split(" ")[0]}
                </p>
                <p className="mt-1 text-[10px] text-[#718e80]">
                  {lastUpdated.toLocaleTimeString("en-IN")}
                </p>
              </div>
              <button
                onClick={refreshCurrentData}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-[#c0d2c7] transition hover:border-emerald-400/30 hover:bg-emerald-400/10 hover:text-emerald-300 disabled:opacity-50"
              >
                <span className={loading ? "animate-spin" : ""}>↻</span>
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 font-bold text-emerald-300">
                {user.name?.charAt(0)?.toUpperCase() || "A"}
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] p-5 md:p-8">
            {error && (
              <div className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-red-400/20 bg-red-400/[0.07] p-4 text-sm text-red-200">
                <span>{error}</span>
                <button
                  onClick={() => setError("")}
                  className="text-red-300 hover:text-white"
                >
                  ×
                </button>
              </div>
            )}

            {loading && !stats ? (
              <div className="flex min-h-[55vh] flex-col items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-400/20 border-t-emerald-400" />
                <p className="mt-4 text-sm text-[#91a99c]">
                  Loading admin dashboard...
                </p>
              </div>
            ) : (
              <>
                {section === "overview" && (
                  <div className="space-y-7">
                    <div className="relative overflow-hidden rounded-3xl border border-emerald-300/10 bg-gradient-to-br from-[#174b35] via-[#123d2c] to-[#10271f] p-7 md:p-9">
                      <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border border-emerald-300/10" />
                      <div className="pointer-events-none absolute -right-1 top-0 h-56 w-56 rounded-full border border-emerald-300/10" />
                      <div className="relative max-w-2xl">
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-emerald-200/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                          Admin control center
                        </span>
                        <h2 className="mt-5 text-3xl font-bold tracking-tight text-white md:text-4xl">
                          Your platform,{" "}
                          <span className="text-emerald-300">at a glance.</span>
                        </h2>
                        <p className="mt-3 max-w-xl text-sm leading-7 text-[#b4d0c0]">
                          Monitor platform growth, manage users, and track
                          AI-powered crop disease predictions from one place.
                        </p>
                        <button
                          onClick={() => setSection("analytics")}
                          className="mt-6 rounded-xl bg-emerald-400 px-5 py-3 text-xs font-bold text-[#092117] transition hover:bg-emerald-300"
                        >
                          Explore analytics →
                        </button>
                      </div>
                      <div className="absolute bottom-5 right-8 hidden text-8xl opacity-20 md:block">
                        🌱
                      </div>
                    </div>

                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-white">
                            Platform overview
                          </h3>
                          <p className="mt-1 text-xs text-[#789487]">
                            Key metrics from your platform
                          </p>
                        </div>
                        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-semibold text-emerald-300">
                          Live data
                        </span>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard
                          label="Total users"
                          value={stats?.total_users ?? 0}
                          icon="♙"
                          detail="Registered platform users"
                          accent="green"
                        />
                        <StatCard
                          label="Total predictions"
                          value={stats?.predictions ?? 0}
                          icon="▣"
                          detail="AI disease predictions"
                          accent="blue"
                        />
                        <StatCard
                          label="Disease classes"
                          value={stats?.disease_classes ?? 0}
                          icon="✿"
                          detail="Supported disease categories"
                          accent="purple"
                        />
                        <StatCard
                          label="Administrators"
                          value={stats?.total_admins ?? 0}
                          icon="♛"
                          detail="Platform administrators"
                          accent="amber"
                        />
                      </div>
                    </div>

                    <div className="grid gap-5 xl:grid-cols-3">
                      <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-6 xl:col-span-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-bold text-white">
                              Recent predictions
                            </h3>
                            <p className="mt-1 text-xs text-[#789487]">
                              Latest AI prediction activity
                            </p>
                          </div>
                          <button
                            onClick={() => setSection("predictions")}
                            className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                          >
                            View all →
                          </button>
                        </div>

                        <div className="mt-5 overflow-x-auto">
                          {predictions.length === 0 ? (
                            <EmptyState message="No predictions available yet." />
                          ) : (
                            <table className="w-full min-w-[500px] text-left">
                              <thead>
                                <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-wider text-[#718e80]">
                                  <th className="pb-3 font-semibold">Disease</th>
                                  <th className="pb-3 font-semibold">User</th>
                                  <th className="pb-3 font-semibold">Confidence</th>
                                  <th className="pb-3 font-semibold">Date</th>
                                </tr>
                              </thead>
                              <tbody>
                                {predictions.slice(0, 5).map((item, index) => (
                                  <tr
                                    key={item.id ?? index}
                                    className="border-b border-white/[0.045] last:border-0"
                                  >
                                    <td className="py-4 text-xs font-semibold text-[#d6e5dc]">
                                      {getDiseaseName(item)}
                                    </td>
                                    <td className="py-4 text-xs text-[#91a99c]">
                                      {item.user_name || "User"}
                                    </td>
                                    <td className="py-4 text-xs font-semibold text-emerald-300">
                                      {getConfidence(item.confidence)}
                                    </td>
                                    <td className="py-4 text-xs text-[#789487]">
                                      {getDate(item.created_at)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-6">
                        <h3 className="font-bold text-white">Model performance</h3>
                        <p className="mt-1 text-xs text-[#789487]">
                          AI model evaluation metrics
                        </p>

                        <div className="mt-7 space-y-7">
                          <div>
                            <div className="mb-2 flex justify-between">
                              <span className="text-xs text-[#a8beb1]">
                                Test accuracy
                              </span>
                              <span className="text-sm font-bold text-emerald-300">
                                {getPercentage(stats?.test_accuracy)}
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-[#1c3b2d]">
                              <div
                                className="h-full rounded-full bg-emerald-400"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Number(stats?.test_accuracy ?? 0) <= 1
                                      ? Number(stats?.test_accuracy ?? 0) * 100
                                      : Number(stats?.test_accuracy ?? 0)
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="mb-2 flex justify-between">
                              <span className="text-xs text-[#a8beb1]">
                                Macro F1 score
                              </span>
                              <span className="text-sm font-bold text-sky-300">
                                {getPercentage(stats?.macro_f1)}
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-[#1c3b2d]">
                              <div
                                className="h-full rounded-full bg-sky-400"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Number(stats?.macro_f1 ?? 0) <= 1
                                      ? Number(stats?.macro_f1 ?? 0) * 100
                                      : Number(stats?.macro_f1 ?? 0)
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="mt-8 rounded-xl border border-emerald-400/10 bg-emerald-400/[0.06] p-4">
                          <p className="text-xs font-semibold text-emerald-200">
                            Hybrid CNN-Transformer model
                          </p>
                          <p className="mt-1 text-[11px] leading-5 text-[#89a998]">
                            Multimodal crop disease prediction system.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-5">
                        <p className="text-xs text-[#789487]">Normal users</p>
                        <p className="mt-2 text-2xl font-bold text-white">
                          {stats?.normal_users ?? 0}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-5">
                        <p className="text-xs text-[#789487]">Last refreshed</p>
                        <p className="mt-2 text-sm font-bold text-white">
                          {lastUpdated.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {section === "users" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        User management
                      </h2>
                      <p className="mt-2 text-sm text-[#789487]">
                        View, manage, and control platform user accounts.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-5">
                      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-lg font-bold text-white">
                            Registered users
                          </p>
                          <p className="mt-1 text-xs text-[#789487]">
                            {users.length} accounts found
                          </p>
                        </div>
                        <input
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search name, email or role..."
                          className="w-full rounded-xl border border-white/10 bg-[#0a1e16] px-4 py-3 text-xs text-white outline-none placeholder:text-[#607d6e] focus:border-emerald-400/50 sm:max-w-xs"
                        />
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[650px] text-left">
                          <thead>
                            <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-[#718e80]">
                              <th className="px-3 py-4">User</th>
                              <th className="px-3 py-4">Email</th>
                              <th className="px-3 py-4">Role</th>
                              <th className="px-3 py-4">Joined</th>
                              <th className="px-3 py-4">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredUsers.map((item) => (
                              <tr
                                key={item.id}
                                className="border-b border-white/[0.045] last:border-0 hover:bg-white/[0.02]"
                              >
                                <td className="px-3 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/10 text-xs font-bold text-emerald-300">
                                      {item.name?.charAt(0)?.toUpperCase() || "U"}
                                    </div>
                                    <span className="text-xs font-semibold text-[#d6e5dc]">
                                      {item.name}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-3 py-4 text-xs text-[#91a99c]">
                                  {item.email}
                                </td>
                                <td className="px-3 py-4">
                                  <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] font-semibold text-emerald-300">
                                    {item.role}
                                  </span>
                                </td>
                                <td className="px-3 py-4 text-xs text-[#789487]">
                                  {getDate(item.created_at)}
                                </td>
                                <td className="px-3 py-4">
                                  <div className="flex items-center gap-2">
                                    <select
                                      value={item.role}
                                      onChange={(e) =>
                                        updateUserRole(item.id, e.target.value)
                                      }
                                      className="rounded-lg border border-white/10 bg-[#0a1e16] px-2 py-2 text-[10px] text-white outline-none"
                                    >
                                      <option value="user">User</option>
                                      <option value="admin">Admin</option>
                                    </select>
                                    <button
                                      onClick={() => deleteUser(item.id)}
                                      className="rounded-lg border border-red-400/20 bg-red-400/[0.06] px-3 py-2 text-[10px] font-semibold text-red-300 hover:bg-red-400/15"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {filteredUsers.length === 0 && (
                          <EmptyState message="No matching users found." />
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {section === "predictions" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        Prediction records
                      </h2>
                      <p className="mt-2 text-sm text-[#789487]">
                        Review crop disease predictions generated by the AI.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-5">
                      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-lg font-bold text-white">
                            All predictions
                          </p>
                          <p className="mt-1 text-xs text-[#789487]">
                            {predictions.length} records
                          </p>
                        </div>
                        <input
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search disease or user..."
                          className="w-full rounded-xl border border-white/10 bg-[#0a1e16] px-4 py-3 text-xs text-white outline-none placeholder:text-[#607d6e] focus:border-emerald-400/50 sm:max-w-xs"
                        />
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left">
                          <thead>
                            <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-[#718e80]">
                              <th className="px-3 py-4">ID</th>
                              <th className="px-3 py-4">Disease</th>
                              <th className="px-3 py-4">User</th>
                              <th className="px-3 py-4">Confidence</th>
                              <th className="px-3 py-4">Severity</th>
                              <th className="px-3 py-4">Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredPredictions.map((item, index) => (
                              <tr
                                key={item.id ?? index}
                                className="border-b border-white/[0.045] last:border-0"
                              >
                                <td className="px-3 py-4 text-xs text-[#789487]">
                                  #{item.id ?? index + 1}
                                </td>
                                <td className="px-3 py-4 text-xs font-semibold text-[#d6e5dc]">
                                  {getDiseaseName(item)}
                                </td>
                                <td className="px-3 py-4 text-xs text-[#91a99c]">
                                  {item.user_name || "User"}
                                </td>
                                <td className="px-3 py-4 text-xs font-semibold text-emerald-300">
                                  {getConfidence(item.confidence)}
                                </td>
                                <td className="px-3 py-4 text-xs text-[#b4c8ba]">
                                  {item.severity || "—"}
                                </td>
                                <td className="px-3 py-4 text-xs text-[#789487]">
                                  {getDate(item.created_at)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {filteredPredictions.length === 0 && (
                          <EmptyState message="No prediction records found." />
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {section === "analytics" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        Platform analytics
                      </h2>
                      <p className="mt-2 text-sm text-[#789487]">
                        Understand disease trends and model performance.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <StatCard
                        label="Model accuracy"
                        value={getPercentage(stats?.test_accuracy)}
                        icon="◉"
                        detail="Test dataset accuracy"
                        accent="green"
                      />
                      <StatCard
                        label="Macro F1 score"
                        value={getPercentage(stats?.macro_f1)}
                        icon="◈"
                        detail="Model classification performance"
                        accent="blue"
                      />
                    </div>

                    <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-6">
                      <h3 className="font-bold text-white">
                        Disease distribution
                      </h3>
                      <p className="mt-1 text-xs text-[#789487]">
                        Prediction count by disease category
                      </p>

                      {groupedAnalytics.length === 0 ? (
                        <EmptyState message="No analytics data available." />
                      ) : (
                        <div className="mt-7 space-y-6">
                          {groupedAnalytics.map((item, index) => (
                            <div key={`${item.name}-${index}`}>
                              <div className="mb-2 flex items-center justify-between gap-3">
                                <span className="text-xs font-medium text-[#c4d6cb]">
                                  {item.name}
                                </span>
                                <span className="text-xs font-bold text-emerald-300">
                                  {item.count}
                                </span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-[#1c3b2d]">
                                <div
                                  className="h-full rounded-full bg-emerald-400"
                                  style={{
                                    width: `${(item.count / maxAnalytics) * 100}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {section === "activity" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        Activity logs
                      </h2>
                      <p className="mt-2 text-sm text-[#789487]">
                        Recent prediction activity recorded by the platform.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-6">
                      {predictions.length === 0 ? (
                        <EmptyState message="No recent activity available." />
                      ) : (
                        <div className="space-y-5">
                          {predictions.map((item, index) => (
                            <div
                              key={item.id ?? index}
                              className="flex gap-4 border-b border-white/[0.06] pb-5 last:border-0 last:pb-0"
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-lg text-emerald-300">
                                🌿
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-[#d6e5dc]">
                                  New crop disease prediction
                                </p>
                                <p className="mt-1 text-xs text-[#91a99c]">
                                  {item.user_name || "A user"} generated a
                                  prediction for{" "}
                                  <span className="font-semibold text-emerald-300">
                                    {getDiseaseName(item)}
                                  </span>
                                  .
                                </p>
                                <p className="mt-2 text-[10px] text-[#718e80]">
                                  {getDate(item.created_at)}
                                </p>
                              </div>
                              <span className="h-fit rounded-full bg-emerald-400/10 px-2.5 py-1 text-[9px] font-semibold text-emerald-300">
                                Prediction
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {section === "settings" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        System settings
                      </h2>
                      <p className="mt-2 text-sm text-[#789487]">
                        Platform information and administrator account details.
                      </p>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-2">
                      <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-6">
                        <h3 className="font-bold text-white">
                          Platform information
                        </h3>
                        <div className="mt-5 space-y-4">
                          {[
                            ["Platform", "AgroFusionAI"],
                            ["Project", "Crop Disease Prediction Using Multimodal Data"],
                            ["Frontend", "React + TypeScript"],
                            ["Backend", "FastAPI"],
                            ["AI architecture", "Hybrid CNN-Transformer"],
                            ["API base URL", API_BASE],
                          ].map(([label, value]) => (
                            <div
                              key={label}
                              className="flex flex-col justify-between gap-1 border-b border-white/[0.06] pb-3 sm:flex-row"
                            >
                              <span className="text-xs text-[#789487]">
                                {label}
                              </span>
                              <span className="break-all text-xs font-semibold text-[#d1e1d7] sm:text-right">
                                {value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/[0.07] bg-[#10271f] p-6">
                        <h3 className="font-bold text-white">
                          Administrator account
                        </h3>
                        <div className="mt-6 flex items-center gap-4">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/10 text-xl font-bold text-emerald-300">
                            {user.name?.charAt(0)?.toUpperCase() || "A"}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-white">
                              {user.name}
                            </p>
                            <p className="mt-1 break-all text-xs text-[#789487]">
                              {user.email}
                            </p>
                          </div>
                        </div>

                        <div className="mt-6 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] p-4">
                          <p className="text-xs font-semibold text-emerald-300">
                            Administrator access
                          </p>
                          <p className="mt-1 text-[11px] leading-5 text-[#91a99c]">
                            You are currently accessing the administrative
                            control panel.
                          </p>
                        </div>

                        <button
                          onClick={onLogout}
                          className="mt-5 w-full rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-xs font-bold text-red-300 transition hover:bg-red-400/15"
                        >
                          Sign out of admin panel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            <footer className="mt-10 flex flex-col justify-between gap-2 border-t border-white/[0.07] pt-5 text-[10px] text-[#607d6e] sm:flex-row">
              <p>© 2026 AgroFusionAI. All rights reserved.</p>
              <p>Admin Console · Crop Intelligence Platform</p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
