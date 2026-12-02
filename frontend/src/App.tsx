
import {
  ChangeEvent,
  FormEvent,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { motion } from "motion/react";

import AdminLogin from "./AdminLogin";
import AdminDashboard from "./AdminDashboard";

import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html, Line } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type Page = "dashboard" | "prediction" | "history" | "analytics" | "about";
type EnvironmentMode = "automatic" | "manual";

type EnvironmentData = {
  temperature?: number;
  humidity?: number;
  rainfall?: number;
  wind_speed?: number;
  soil_ph?: number;
  soil_moisture?: number;
  nitrogen?: number;
};

type LeafModelDimensions = {
  width: number;
  height: number;
};

type AttentionRegion = {
  label: string;
  center?: { x: number; y: number };
  uv?: { u: number; v: number };
  bounding_box?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  mean_attention?: number;
  maximum_attention?: number;
  leaf_area_percent?: number;
};

type InfectionAnalysis = {
  status?: string;
  regions?: AttentionRegion[];
  region_count?: number;
  estimated_attention_area_percent?: number;
  disclaimer?: string;
};

type PredictionRecord = {
  id: string;
  date: string;
  disease: string;
  cropType?: string;
  predictedCrop?: string;
  cropMatch?: boolean | null;
  symptoms?: string;
  confidence: number;
  severity: string;
  recommendation: string;
  environment: EnvironmentData;
  imageName: string;
  gradcam_url?: string | null;
  leaf_model_url?: string | null;
  leaf_model_status?: string | null;
  leaf_model_dimensions?: LeafModelDimensions | null;
  infection_analysis?: InfectionAnalysis | null;
};

type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type IconName =
  | "dashboard" | "scan" | "list" | "chart" | "info"
  | "leaf" | "arrow" | "upload" | "refresh" | "trash"
  | "thermometer" | "droplet" | "cloud" | "wind" | "soil"
  | "check" | "grid" | "menu" | "close" | "logout" | "user"
  | "activity" | "clock" | "shield" | "sun" | "sparkles"
  | "eye" | "settings";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const HISTORY_KEY = "agrofusionai_prediction_history";
const AUTH_TOKEN_KEY = "agrofusionai_access_token";
const AUTH_USER_KEY = "agrofusionai_user";

const CHART_COLORS = [
  "#176b45",
  "#4b9b6a",
  "#8fbd91",
  "#c1d8ae",
  "#d9a441",
  "#a7b8a8",
  "#6a8c79",
  "#b7a47a",
];

// --------------------------------------------------
// ICONS
// --------------------------------------------------

function Icon({
  name,
  size = 18,
}: {
  name: IconName | string;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "dashboard":
    case "grid":
      return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>;

    case "scan":
      return <svg {...common}><path d="M7 3H5a2 2 0 0 0-2 2v2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M3 17v2a2 2 0 0 0 2 2h2M8 12h8" /></svg>;

    case "list":
      return <svg {...common}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>;

    case "chart":
    case "activity":
      return <svg {...common}><path d="M4 19V5M4 19h17M7 15l4-4 3 2 5-6" /></svg>;

    case "info":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 10v6M12 7h.01" /></svg>;

    case "leaf":
      return <svg {...common}><path d="M20.8 3.2C12.5 3.5 5.1 7.2 4.2 14c-.5 3.5 2 5.8 5.4 5.4 6.8-.9 10.5-8.3 10.8-16.2Z" /><path d="M4.5 19.5c2.7-4 6.1-6.8 10.4-8.8" /></svg>;

    case "arrow":
      return <svg {...common}><path d="M5 12h13m-5-6 6 6-6 6" /></svg>;

    case "upload":
      return <svg {...common}><path d="M12 16V4m-5 5 5-5 5 5M5 20h14" /></svg>;

    case "refresh":
      return <svg {...common}><path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4" /></svg>;

    case "trash":
      return <svg {...common}><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" /></svg>;

    case "thermometer":
      return <svg {...common}><path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0ZM12 7v8" /></svg>;

    case "droplet":
      return <svg {...common}><path d="M12 3s6 6.2 6 11a6 6 0 0 1-12 0c0-4.8 6-11 6-11Z" /></svg>;

    case "cloud":
      return <svg {...common}><path d="M17.5 19H8a5 5 0 1 1 1.1-9.9A6 6 0 0 1 20 12.5 3.5 3.5 0 0 1 17.5 19Z" /></svg>;

    case "wind":
      return <svg {...common}><path d="M3 8h10a2 2 0 1 0-2-2M3 12h15a2 2 0 1 1-2 2M3 16h7a2 2 0 1 0-2 2" /></svg>;

    case "soil":
      return <svg {...common}><path d="M4 19h16M6 16h12M8 13h8M12 13V5m-3 3 3-3 3 3" /></svg>;

    case "check":
      return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;

    case "menu":
      return <svg {...common}><path d="M4 6h16M4 12h16M4 18h16" /></svg>;

    case "close":
      return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;

    case "logout":
      return <svg {...common}><path d="m10 17 5-5-5-5m5 5H3m18 7V5a2 2 0 0 0-2-2h-5" /></svg>;

    case "user":
      return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;

    case "clock":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;

    case "shield":
      return <svg {...common}><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></svg>;

    case "sun":
      return <svg {...common}><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>;

    case "sparkles":
      return <svg {...common}><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 15l1 2.5 2.5 1-2.5 1L19 22l-1-2.5-2.5-1 2.5-1L19 15Z" /></svg>;

    case "eye":
      return <svg {...common}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>;

    case "settings":
      return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.6-1.4-2.4 1.4-1.1a8 8 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1 0 1.9Z" /></svg>;

    default:
      return <svg {...common}><circle cx="12" cy="12" r="8" /></svg>;
  }
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function formatDisease(value: string) {
  if (!value) return "Unknown";

  return value
    .replace(/___/g, " - ")
    .replace(/__/g, " ")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isHealthyDisease(value: string) {
  return value.toLowerCase().includes("healthy");
}

function getConfidenceClass(value: number) {
  if (value >= 80) return "text-[#28784f]";
  if (value >= 60) return "text-[#a26b16]";
  return "text-[#a1433b]";
}

function getSeverityClass(severity: string) {
  const value = severity.toLowerCase();

  if (
    value.includes("healthy") ||
    value.includes("none") ||
    value.includes("normal")
  ) {
    return "bg-[#e5f3e6] text-[#28764d]";
  }

  if (
    value.includes("high") ||
    value.includes("severe") ||
    value.includes("critical")
  ) {
    return "bg-[#fbe7e4] text-[#a34035]";
  }

  if (value.includes("moderate")) {
    return "bg-[#fff1d8] text-[#9a6817]";
  }

  return "bg-[#eaf1ed] text-[#4e7060]";
}

function getInitial(name: string) {
  return name?.trim()?.charAt(0)?.toUpperCase() || "U";
}

// --------------------------------------------------
// 3D LEAF MODEL
// --------------------------------------------------

function LeafModel() {
  const groupRef = useRef<THREE.Group>(null);

  const leafGeometry = useMemo(() => {
    const shape = new THREE.Shape();

    shape.moveTo(0, -1.7);
    shape.bezierCurveTo(-1.45, -0.9, -1.45, 0.9, 0, 1.8);
    shape.bezierCurveTo(1.45, 0.9, 1.45, -0.9, 0, -1.7);

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.07,
      bevelThickness: 0.06,
      curveSegments: 32,
    });
  }, []);

  const veinGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -1.65, 0.2),
      new THREE.Vector3(0, -0.8, 0.2),
      new THREE.Vector3(0, 0, 0.2),
      new THREE.Vector3(0, 0.9, 0.2),
      new THREE.Vector3(0, 1.7, 0.2),
    ]);

    return new THREE.TubeGeometry(curve, 40, 0.018, 8, false);
  }, []);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.18;
      groupRef.current.rotation.z = Math.sin(Date.now() * 0.0005) * 0.035;
    }
  });

  return (
    <group ref={groupRef} rotation={[0.15, 0, -0.15]} scale={0.9}>
      <mesh geometry={leafGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          color="#3c9a61"
          roughness={0.38}
          metalness={0.02}
        />
      </mesh>

      <mesh geometry={veinGeometry}>
        <meshStandardMaterial
          color="#b8e0a8"
          roughness={0.55}
        />
      </mesh>

      <mesh position={[0, -1.7, 0.12]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.5, 8]} />
        <meshStandardMaterial color="#8aaf67" />
      </mesh>

      <mesh position={[-0.48, -0.45, 0.16]} rotation={[0, 0, -0.65]}>
        <cylinderGeometry args={[0.009, 0.009, 0.95, 6]} />
        <meshStandardMaterial color="#b4d99f" />
      </mesh>

      <mesh position={[0.48, 0.25, 0.16]} rotation={[0, 0, 0.65]}>
        <cylinderGeometry args={[0.009, 0.009, 0.95, 6]} />
        <meshStandardMaterial color="#b4d99f" />
      </mesh>
    </group>
  );
}

function LeafViewer() {
  const [show3D, setShow3D] = useState(true);

  return (
    <div className="relative h-[270px] overflow-hidden rounded-[22px] border border-[#dce8d9] bg-[#f0f7ed]">
      <div className="absolute left-4 top-4 z-10">
        <div className="text-[9px] font-bold tracking-[0.17em] text-[#668674]">
          INTERACTIVE LEAF MODEL
        </div>
        <div className="mt-1 text-[12px] font-bold text-[#234333]">
          {show3D ? "3D botanical visualization" : "Leaf concept view"}
        </div>
      </div>

      <div className="absolute right-3 top-3 z-10 flex rounded-lg border border-[#d7e4d4] bg-white/90 p-1">
        <button
          type="button"
          onClick={() => setShow3D(true)}
          className={`rounded-md px-3 py-1.5 text-[9px] font-bold ${
            show3D
              ? "bg-[#176b45] text-white"
              : "text-[#668274]"
          }`}
        >
          3D
        </button>
        <button
          type="button"
          onClick={() => setShow3D(false)}
          className={`rounded-md px-3 py-1.5 text-[9px] font-bold ${
            !show3D
              ? "bg-[#176b45] text-white"
              : "text-[#668274]"
          }`}
        >
          2D
        </button>
      </div>

      {show3D ? (
        <Canvas
          camera={{ position: [0, 0, 5.2], fov: 42 }}
          shadows
        >
          <ambientLight intensity={1.1} />
          <directionalLight
            position={[4, 5, 5]}
            intensity={2}
            castShadow
          />
          <pointLight position={[-4, -2, 3]} intensity={0.6} />
          <Suspense fallback={null}>
            <LeafModel />
          </Suspense>
          <OrbitControls
            enablePan={false}
            enableZoom
            minDistance={3.5}
            maxDistance={7}
            autoRotate={false}
          />
        </Canvas>
      ) : (
        <div className="flex h-full items-center justify-center">
          <div className="relative flex h-[175px] w-[125px] items-center justify-center">
            <div className="h-[155px] w-[95px] rounded-[90%_10%_90%_10%] border-[3px] border-[#28764d] bg-gradient-to-br from-[#83bd78] to-[#26784b] shadow-lg" />
            <div className="absolute h-[140px] w-[2px] rotate-[-28deg] bg-[#d0e6b9]" />
          </div>
        </div>
      )}

      <div className="absolute bottom-3 left-4 z-10 rounded-lg border border-[#dce8d9] bg-white/90 px-3 py-2 text-[9px] font-semibold text-[#668274]">
        Drag to rotate Ãƒâ€šÃ‚Â· Scroll to zoom
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN APP
// --------------------------------------------------

function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(
    window.location.pathname.startsWith("/admin")
  );

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [page, setPage] = useState<Page>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [environmentMode, setEnvironmentMode] =
    useState<EnvironmentMode>("automatic");

  const [environment, setEnvironment] = useState<EnvironmentData>({
    temperature: 25,
    humidity: 70,
    rainfall: 10,
    wind_speed: 5,
    soil_ph: 6.5,
    soil_moisture: 45,
    nitrogen: 30,
  });

  const [cropType, setCropType] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState<PredictionRecord | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<PredictionRecord[]>([]);

  useEffect(() => {
    const syncRoute = () =>
      setIsAdminRoute(window.location.pathname.startsWith("/admin"));

    window.addEventListener("popstate", syncRoute);

    return () => window.removeEventListener("popstate", syncRoute);
  }, []);

  // Restore authentication session
  useEffect(() => {
    async function restoreSession() {
      const savedToken = localStorage.getItem(AUTH_TOKEN_KEY);

      if (!savedToken) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        });

        if (!response.ok) {
          throw new Error("Session expired.");
        }

        const user: AuthUser = await response.json();

        setAuthToken(savedToken);
        setAuthUser(user);

        localStorage.setItem(
          AUTH_USER_KEY,
          JSON.stringify(user)
        );
      } catch {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(AUTH_USER_KEY);
        setAuthToken(null);
        setAuthUser(null);
      } finally {
        setAuthLoading(false);
      }
    }

    restoreSession();
  }, []);

  // Restore prediction history
  useEffect(() => {
    if (!authUser) {
      setHistory([]);
      return;
    }

    try {
      const key = `${HISTORY_KEY}_${authUser.id}`;
      const saved =
        localStorage.getItem(key) ||
        localStorage.getItem(HISTORY_KEY);

      const parsed = saved ? JSON.parse(saved) : [];
      const restored = Array.isArray(parsed) ? parsed : [];

      setHistory(restored);

      if (saved && !localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(restored));
      }
    } catch {
      setHistory([]);
    }
  }, [authUser]);

  // Release image preview memory
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const stats = useMemo(() => {
    const total = history.length;

    const healthy = history.filter(item =>
      isHealthyDisease(item.disease)
    ).length;

    const diseases = total - healthy;

    const average = total
      ? history.reduce(
          (sum, item) => sum + Number(item.confidence || 0),
          0
        ) / total
      : 0;

    return {
      total,
      diseases,
      healthy,
      average,
    };
  }, [history]);

  const recentHistory = useMemo(
    () => history.slice(0, 5),
    [history]
  );

  // Authentication
  async function handleLogin(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    let data: any = null;

    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new Error(
        data?.detail || "Invalid email or password."
      );
    }

    const token = data.access_token;
    const user: AuthUser = data.user;

    if (!token || !user) {
      throw new Error("Invalid login response from server.");
    }

    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));

    setAuthToken(token);
    setAuthUser(user);
    setPage("dashboard");

    if (user.role === "admin") {
      window.history.pushState({}, "", "/admin");
      setIsAdminRoute(true);
    } else {
      setIsAdminRoute(false);
    }
  }

  async function handleAdminLogin(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    let data: any = null;

    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new Error(data?.detail || "Admin login failed.");
    }

    const token = data?.access_token;
    const user: AuthUser = data?.user;

    if (!token || !user) {
      throw new Error("Invalid login response from server.");
    }

    if (user.role !== "admin") {
      throw new Error(
        "Access denied. This account is not an administrator."
      );
    }

    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));

    setAuthToken(token);
    setAuthUser(user);

    window.history.pushState({}, "", "/admin");
    setIsAdminRoute(true);
  }

  async function handleRegister(
    name: string,
    email: string,
    password: string
  ) {
    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });

    let data: any = null;

    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new Error(data?.detail || "Registration failed.");
    }

    await handleLogin(email, password);
  }

  function handleLogout() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);

    setAuthToken(null);
    setAuthUser(null);
    setHistory([]);
    setPrediction(null);
    setSelectedFile(null);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setPreviewUrl("");
    setPage("dashboard");
    setMobileMenuOpen(false);
  }

  function handleAdminBack() {
    window.history.pushState({}, "", "/");
    setIsAdminRoute(false);
  }

  function handleAdminLogout() {
    handleLogout();
    window.history.pushState({}, "", "/admin/login");
    setIsAdminRoute(true);
  }

  function openAdminPortal() {
    window.history.pushState({}, "", "/admin/login");
    setIsAdminRoute(true);
  }

  function navigate(nextPage: Page) {
    setPage(nextPage);
    setMobileMenuOpen(false);
  }

  // File upload
  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setPrediction(null);
    setError("");
  }

  function removeFile() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(null);
    setPreviewUrl("");
    setPrediction(null);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function updateEnvironment(
    key: keyof EnvironmentData,
    value: string
  ) {
    setEnvironment(previous => ({
      ...previous,
      [key]: value.trim() === "" ? undefined : Number(value),
    }));
  }

  // Actual prediction API call
  async function handlePrediction(event: FormEvent) {
    event.preventDefault();

    if (!selectedFile) {
      setError("Please upload a crop leaf image first.");
      return;
    }

    setLoading(true);
    setError("");
    setPrediction(null);

    try {
      const formData = new FormData();

      formData.append("file", selectedFile);
      formData.append("environment_mode", environmentMode);

      if (cropType) {
        formData.append("crop_type", cropType);
      }

      if (symptoms.trim()) {
        formData.append("symptoms", symptoms.trim());
      }

      if (environmentMode === "manual") {
        Object.entries(environment).forEach(([key, value]) => {
          if (value !== undefined) {
            formData.append(key, String(value));
          }
        });
      }

      const token = localStorage.getItem(AUTH_TOKEN_KEY);

      if (!token) {
        throw new Error(
          "Your login session has expired. Please log in again."
        );
      }

      const response = await fetch(
        `${API_BASE_URL}/api/prediction/predict`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        let message =
          `Prediction failed with status ${response.status}.`;

        try {
          const errorData = await response.json();

          if (errorData?.detail) {
            message =
              typeof errorData.detail === "string"
                ? errorData.detail
                : JSON.stringify(errorData.detail);
          }
        } catch {
          // Keep the default message
        }

        throw new Error(message);
      }

      const data = await response.json();
      const confidence = Number(data.confidence ?? 0);

      const record: PredictionRecord = {
        id:
          typeof crypto !== "undefined" &&
          typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`,

        date: new Date().toISOString(),
        disease: String(data.disease ?? "Unknown"),
        cropType: String(data.crop_type ?? cropType ?? ""),
        predictedCrop:
          typeof data.predicted_crop === "string"
            ? data.predicted_crop
            : "",
        cropMatch:
          typeof data.crop_match === "boolean"
            ? data.crop_match
            : null,
        symptoms:
          typeof data.symptoms === "string"
            ? data.symptoms
            : symptoms.trim(),
        confidence: Number.isFinite(confidence)
          ? confidence
          : 0,
        severity: String(data.severity ?? "Detected"),
        recommendation: String(
          data.recommendation ?? "No recommendation available."
        ),
        environment: data.environment ?? environment,
        imageName: selectedFile.name,
        gradcam_url:
          typeof data.gradcam_url === "string"
            ? data.gradcam_url
            : null,

        leaf_model_url:
          typeof data.leaf_model_url === "string"
            ? data.leaf_model_url
            : null,

        leaf_model_status:
          typeof data.leaf_model_status === "string"
            ? data.leaf_model_status
            : null,

        leaf_model_dimensions:
          data.leaf_model_dimensions &&
          Number.isFinite(Number(data.leaf_model_dimensions.width)) &&
          Number.isFinite(Number(data.leaf_model_dimensions.height))
            ? {
                width: Number(data.leaf_model_dimensions.width),
                height: Number(data.leaf_model_dimensions.height),
              }
            : null,

        infection_analysis:
          data.infection_analysis &&
          typeof data.infection_analysis === "object"
            ? data.infection_analysis
            : null,
      };

      setPrediction(record);

      setHistory(previous => {
        const updated = [record, ...previous];

        try {
          if (authUser) {
            localStorage.setItem(
              `${HISTORY_KEY}_${authUser.id}`,
              JSON.stringify(updated)
            );
          }
        } catch {
          // Local storage may be unavailable
        }

        return updated;
      });
    } catch (err) {
      console.error("AgroFusionAI prediction error:", err);

      setError(
        err instanceof TypeError && err.message === "Failed to fetch"
          ? "Unable to connect to the AI backend. Make sure FastAPI is running at http://127.0.0.1:8000."
          : err instanceof Error
            ? err.message
            : "Unable to connect to the prediction service."
      );
    } finally {
      setLoading(false);
    }
  }

  function clearHistory() {
    setHistory([]);

    if (authUser) {
      localStorage.removeItem(
        `${HISTORY_KEY}_${authUser.id}`
      );
    }
  }

  // Loading screen
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eef3eb]">
        <div className="text-center">
          <img
            src="/images/agrofusionai-logo3.png"
            alt="AgroFusionAI"
            className="mx-auto h-[70px] w-[230px] object-contain"
          />

          <div className="mt-7 flex items-center justify-center gap-3 text-xs font-semibold text-[#587064]">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#c8d8c7] border-t-[#176b45]" />
            Restoring your session...
          </div>
        </div>
      </div>
    );
  }

  // Admin routes remain unchanged
  if (isAdminRoute) {
    if (authUser && authToken && authUser.role === "admin") {
      return (
        <AdminDashboard
          user={authUser}
          token={authToken}
          onLogout={handleAdminLogout}
        />
      );
    }

    return (
      <AdminLogin
        onLogin={handleAdminLogin}
        onBack={handleAdminBack}
      />
    );
  }

  // Login / registration
  if (!authUser || !authToken) {
    return (
      <AuthScreen
        onLogin={handleLogin}
        onRegister={handleRegister}
        onAdminPortal={openAdminPortal}
      />
    );
  }

  // Main user workspace
  return (
    <div className="min-h-screen bg-[#f7f5ec] text-[#092d23]">
      {/* FRAMER-INSPIRED NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-white/[0.12] bg-[#092d23]/95 text-white shadow-[0_8px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl">
        <div className="mx-auto flex min-h-[88px] max-w-[1440px] items-center justify-between gap-4 px-5 py-3 md:px-8">

          <button
            type="button"
            onClick={() => navigate("dashboard")}
            className="flex shrink-0 items-center"
          >
            <img
              src="/images/agrofusionai-logo3.png"
              alt="AgroFusionAI"
              className="h-[48px] w-[155px] object-contain object-left"
            />
          </button>

          <nav className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] p-1 lg:flex">
            {[
              { id: "dashboard", label: "Dashboard" },
              { id: "prediction", label: "AI Prediction" },
              { id: "history", label: "History" },
              { id: "analytics", label: "Analytics" },
              { id: "about", label: "About" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id as Page)}
                className={`rounded-full px-4 py-2.5 text-[13px] font-semibold transition-all duration-300 ${
                  page === item.id
                    ? "bg-white text-[#092d23]"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-white/15 px-3 py-2 sm:flex">
              <span className="h-2 w-2 rounded-full bg-[#83d6a0]" />
              <span className="text-[10px] font-semibold tracking-wide text-white/80">
                ACTIVE
              </span>
            </div>

            <div className="hidden items-center gap-2 md:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d8e9d8] text-sm font-bold text-[#092d23]">
                {getInitial(authUser.name)}
              </div>
              <div className="max-w-[115px]">
                <div className="truncate text-xs font-semibold">{authUser.name}</div>
                <div className="text-[10px] capitalize text-white/55">{authUser.role}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/10 hover:text-white"
            >
              <Icon name="logout" size={17} />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white lg:hidden"
            >
              <Icon name={mobileMenuOpen ? "close" : "menu"} size={19} />
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="border-t border-white/10 bg-[#092d23] px-5 py-4 lg:hidden">
            {[
              { id: "dashboard", label: "Dashboard" },
              { id: "prediction", label: "AI Prediction" },
              { id: "history", label: "History" },
              { id: "analytics", label: "Analytics" },
              { id: "about", label: "About" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  navigate(item.id as Page);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full rounded-xl px-4 py-3 text-left text-sm font-semibold ${
                  page === item.id
                    ? "bg-white text-[#092d23]"
                    : "text-white/80 hover:bg-white/10"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* EXISTING APPLICATION PAGES */}
      <main className="min-h-[calc(100vh-88px)]">
        <motion.div
          key={page}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className={page === "dashboard" ? "w-full px-0 py-0" : "mx-auto w-full max-w-[1180px] px-5 py-8 md:px-8 md:py-12"}
        >

          {page === "dashboard" && (
            <Dashboard
              stats={stats}
              recentHistory={recentHistory}
              history={history}
              userName={authUser.name}
              onPrediction={() => navigate("prediction")}
              onHistory={() => navigate("history")}
              onAnalytics={() => navigate("analytics")}
            />
          )}

          {page === "prediction" && (
            <PredictionPage
              selectedFile={selectedFile}
              previewUrl={previewUrl}
              fileInputRef={fileInputRef}
              environmentMode={environmentMode}
              environment={environment}
              cropType={cropType}
              symptoms={symptoms}
              loading={loading}
              prediction={prediction}
              error={error}
              onFileChange={handleFileChange}
              onRemoveFile={removeFile}
              onEnvironmentModeChange={setEnvironmentMode}
              onEnvironmentChange={updateEnvironment}
              onCropTypeChange={setCropType}
              onSymptomsChange={setSymptoms}
              onSubmit={handlePrediction}
            />
          )}

          {page === "history" && (
            <HistoryPage
              history={history}
              onClear={clearHistory}
              onNewPrediction={() => navigate("prediction")}
            />
          )}

          {page === "analytics" && (
            <AnalyticsPage history={history} stats={stats} />
          )}

          {page === "about" && <AboutPage />}

        </motion.div>
      </main>
    </div>
  );
}


// --------------------------------------------------
// AUTH SCREEN
// --------------------------------------------------

function AuthScreen({
  onLogin,
  onRegister,
  onAdminPortal,
}: {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
  onAdminPortal: () => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (!email.trim()) {
      return setError("Please enter your email address.");
    }

    if (!password) {
      return setError("Please enter your password.");
    }

    if (mode === "register") {
      if (!name.trim()) {
        return setError("Please enter your name.");
      }

      if (password.length < 6) {
        return setError("Password must contain at least 6 characters.");
      }

      if (password !== confirmPassword) {
        return setError("Passwords do not match.");
      }
    }

    setLoading(true);

    try {
      if (mode === "login") {
        await onLogin(email.trim(), password);
      } else {
        await onRegister(name.trim(), email.trim(), password);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function switchMode(nextMode: "login" | "register") {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirmPassword("");
  }

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden bg-cover bg-center bg-no-repeat text-[#173728]"
      style={{ backgroundImage: "url('/agrofusion-login-bg.png')" }}
    >
      <div className="absolute inset-0 bg-[#09291c]/65" />

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-[1600px] grid-cols-1 items-center gap-8 px-5 py-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-14 lg:px-14 xl:px-20">
        <section className="flex flex-col justify-center gap-6 py-5 text-white lg:min-h-[700px] lg:py-12">
          <img
            src="/images/agrofusionai-logo3.png"
            alt="AgroFusionAI Logo"
            className="h-[76px] w-[250px] object-contain object-left drop-shadow-lg sm:h-[90px] sm:w-[300px]"
          />

          <div className="max-w-xl">
            <div className="mb-4 inline-flex rounded-full border border-white/30 bg-white/10 px-4 py-2 text-[10px] font-bold tracking-[0.2em] text-[#d9f4df] backdrop-blur-md">
              INTELLIGENT AGRICULTURE • AI-POWERED INSIGHTS
            </div>

            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl xl:text-6xl">
              Smarter Farming,
              <span className="block text-[#a9e6ae]">Healthier Crops.</span>
            </h1>

            <p className="mt-6 max-w-lg text-sm leading-7 text-white/90 sm:text-base">
              AgroFusionAI is an AI-powered crop disease prediction platform
              that combines leaf image analysis with environmental data to
              help identify crop diseases and support smarter agricultural
              decisions.
            </p>

            <div className="mt-7 grid max-w-lg grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                <div className="text-sm font-bold text-white">AI-Powered Detection</div>
                <p className="mt-1 text-xs leading-5 text-white/75">
                  Intelligent crop disease classification using deep learning.
                </p>
              </div>

              <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                <div className="text-sm font-bold text-white">Multimodal Analysis</div>
                <p className="mt-1 text-xs leading-5 text-white/75">
                  Leaf images and environmental conditions work together.
                </p>
              </div>
            </div>

            <p className="mt-7 text-[10px] font-semibold tracking-[0.16em] text-white/65">
              CROP DISEASE PREDICTION USING MULTIMODAL DATA
            </p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[520px] rounded-[28px] border border-white/50 bg-white/95 p-7 shadow-[0_25px_80px_rgba(0,0,0,0.25)] backdrop-blur-xl sm:p-10">
              <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
                {mode === "login" ? "WELCOME BACK" : "CREATE ACCOUNT"}
              </div>

              <h2 className="mt-3 text-[30px] font-bold tracking-tight text-[#173728]">
                {mode === "login"
                  ? "Sign in to AgroFusionAI"
                  : "Create your AgroFusionAI account"}
              </h2>

              <p className="mt-3 max-w-md text-[12px] leading-6 text-[#71867c]">
                {mode === "login"
                  ? "Access your crop disease prediction workspace and saved diagnostic history."
                  : "Create a user account to start using the multimodal crop disease prediction platform."}
              </p>

            <div className="mt-7 grid grid-cols-2 rounded-xl bg-[#f0f5ef] p-1">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`rounded-lg px-3 py-3 text-[11px] font-bold transition ${
                  mode === "login"
                    ? "bg-white text-[#176b45] shadow-sm"
                    : "text-[#71877b]"
                }`}
              >
                Login
              </button>

              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`rounded-lg px-3 py-3 text-[11px] font-bold transition ${
                  mode === "register"
                    ? "bg-white text-[#176b45] shadow-sm"
                    : "text-[#71877b]"
                }`}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {mode === "register" && (
                <label className="block">
                  <div className="mb-2 text-[10px] font-bold tracking-[0.08em] text-[#60786c]">
                    FULL NAME
                  </div>

                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your name"
                    autoComplete="name"
                    className="w-full rounded-xl border border-[#d9e3d7] bg-[#fafcf9] px-4 py-3.5 text-xs outline-none transition-all duration-200 focus:border-[#5c9870] focus:ring-4 focus:ring-[#dcebdd]/80"
                  />
                </label>
              )}

              <label className="block">
                <div className="mb-2 text-[10px] font-bold tracking-[0.08em] text-[#60786c]">
                  EMAIL ADDRESS
                </div>

                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  className="w-full rounded-xl border border-[#d9e3d7] bg-[#fafcf9] px-4 py-3.5 text-xs outline-none transition-all duration-200 focus:border-[#5c9870] focus:ring-4 focus:ring-[#dcebdd]/80"
                />
              </label>

              <label className="block">
                <div className="mb-2 text-[10px] font-bold tracking-[0.08em] text-[#60786c]">
                  PASSWORD
                </div>

                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={
                    mode === "login"
                      ? "current-password"
                      : "new-password"
                  }
                  className="w-full rounded-xl border border-[#d9e3d7] bg-[#fafcf9] px-4 py-3.5 text-xs outline-none transition-all duration-200 focus:border-[#5c9870] focus:ring-4 focus:ring-[#dcebdd]/80"
                />
              </label>

              {mode === "register" && (
                <label className="block">
                  <div className="mb-2 text-[10px] font-bold tracking-[0.08em] text-[#60786c]">
                    CONFIRM PASSWORD
                  </div>

                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-[#d9e3d7] bg-[#fafcf9] px-4 py-3.5 text-xs outline-none transition-all duration-200 focus:border-[#5c9870] focus:ring-4 focus:ring-[#dcebdd]/80"
                  />
                </label>
              )}

              {error && (
                <div className="rounded-xl border border-[#f0cfc9] bg-[#fff6f4] px-4 py-3 text-[11px] leading-5 text-[#9a4036]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#176b45] px-5 py-4 text-xs font-bold text-white shadow-[0_8px_18px_rgba(23,107,69,0.18)] transition hover:bg-[#115b3a] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    {mode === "login"
                      ? "Signing in..."
                      : "Creating account..."}
                  </>
                ) : (
                  <>
                    {mode === "login" ? "Sign In" : "Create Account"}
                    <Icon name="arrow" size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 rounded-xl border border-[#e0e8de] bg-[#f7faf6] p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e8f3e8] text-[#337b55]">
                  <Icon name="check" size={15} />
                </div>

                <div>
                  <div className="text-[10px] font-bold text-[#365746]">
                    Secure account access
                  </div>

                  <div className="mt-1 text-[9px] leading-4 text-[#81938a]">
                    Your account uses authenticated sessions to protect
                    access to the AgroFusionAI workspace.
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#e7eee5] pt-5">
              <span className="text-[10px] text-[#82938a]">
                Administrator access?
              </span>

              <button
                type="button"
                onClick={onAdminPortal}
                className="inline-flex items-center gap-2 rounded-lg border border-[#cbdcc9] bg-white px-4 py-2.5 text-[10px] font-bold text-[#176b45] transition hover:border-[#176b45] hover:bg-[#f3f8f1]"
              >
                <Icon name="user" size={14} />
                Open Admin Portal
                <Icon name="arrow" size={13} />
              </button>
            </div>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// SIDEBAR ITEM
// --------------------------------------------------

function SidebarItem({
  icon,
  label,
  active,
  onClick,
}: {
  icon: IconName;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[11px] font-semibold transition ${
        active
          ? "bg-[#176b45] text-white shadow-[0_7px_18px_rgba(0,0,0,0.12)]"
          : "text-[#9bbbab] hover:bg-[#104d37] hover:text-white"
      }`}
    >
      <Icon name={icon} size={17} />
      <span>{label}</span>
    </button>
  );
}

// --------------------------------------------------
// STAT CARD
// --------------------------------------------------

function StatCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string;
  description: string;
  icon: IconName;
}) {
  return (
    <div className="rounded-[21px] border border-[#dbe4d9] bg-white p-6 shadow-[0_7px_24px_rgba(24,57,40,0.03)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(24,57,40,0.07)]">
      <div className="flex items-start justify-between">
        <div className="text-[10px] font-semibold tracking-[0.13em] text-[#6b8277]">
          {label}
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#edf5eb] text-[#39805a]">
          <Icon name={icon} size={16} />
        </div>
      </div>

      <div className="mt-7 text-[31px] font-bold tracking-tight text-[#173728]">
        {value}
      </div>

      <div className="mt-1 text-[10px] text-[#82938a]">
        {description}
      </div>
    </div>
  );
}

// --------------------------------------------------

// ANALYTICS KPI CARD
function AnalyticsStatCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string;
  description: string;
  icon: IconName;
}) {
  return (
    <div className="group relative overflow-hidden rounded-[24px] border border-[#d7e5d8] bg-gradient-to-br from-white via-white to-[#edf5ec] p-6 shadow-[0_10px_30px_rgba(24,57,40,0.055)] transition-all duration-300 hover:-translate-y-1 hover:border-[#a9c9ad] hover:shadow-[0_18px_38px_rgba(24,57,40,0.11)]">
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#dcebdc]/60 transition-transform duration-500 group-hover:scale-125" />

      <div className="relative flex items-start justify-between">
        <div className="text-[10px] font-bold tracking-[0.15em] text-[#658576]">
          {label}
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dce9dc] bg-[#eaf3e9] text-[#34734f]">
          <Icon name={icon} size={17} />
        </div>
      </div>

      <div className="relative mt-6 font-['Inter_Tight'] text-[34px] font-bold tracking-tight text-[#123b2b]">
        {value}
      </div>

      <div className="relative mt-1 text-[11px] font-medium text-[#82958a]">
        {description}
      </div>
    </div>
  );
}
// DASHBOARD
// --------------------------------------------------

function Dashboard({
  stats,
  recentHistory,
  history,
  userName,
  onPrediction,
  onHistory,
  onAnalytics,
}: {
  stats: {
    total: number;
    diseases: number;
    healthy: number;
    average: number;
  };
  recentHistory: PredictionRecord[];
  history: PredictionRecord[];
  userName: string;
  onPrediction: () => void;
  onHistory: () => void;
  onAnalytics: () => void;
}) {
  const [activityRange, setActivityRange] = useState<7 | 30>(7);

  const trendData = useMemo(() => {
    const days: {
      date: string;
      fullDate: string;
      predictions: number;
    }[] = [];

    for (let i = activityRange - 1; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      const count = history.filter(item => {
        const itemDate = new Date(item.date);
        return itemDate >= date && itemDate < nextDay;
      }).length;

      days.push({
        date: activityRange === 7
          ? date.toLocaleDateString("en", { weekday: "short" })
          : date.toLocaleDateString("en", { day: "numeric", month: "short" }),
        fullDate: date.toLocaleDateString(),
        predictions: count,
      });
    }

    return days;
  }, [history, activityRange]);

  const firstName = userName.trim().split(" ")[0] || "there";

  return (
    <motion.div
      className="agro-dashboard w-full space-y-0"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
    >
      {/* FRAMER-STYLE HERO */}
      <section className="relative overflow-hidden bg-[#092d23] text-white">
        <div className="pointer-events-none absolute -right-28 -top-32 h-[430px] w-[430px] rounded-full bg-[#236b4b]/30 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-40 left-[30%] h-[380px] w-[380px] rounded-full bg-[#4d8962]/20 blur-[100px]" />

        <div className="relative mx-auto grid min-h-[528px] max-w-[1180px] items-center gap-8 px-6 py-14 md:px-10 lg:grid-cols-[1.15fr_.85fr] lg:py-16">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-[10px] font-semibold tracking-[0.16em] text-[#b9d8c4]">
              <span className="h-2 w-2 rounded-full bg-[#8bc69a]" />
              AGROFUSIONAI Ã‚Â· CROP INTELLIGENCE
            </div>

            <h1 className="mt-8 max-w-[650px] font-semibold leading-[1.12] tracking-[-0.045em] text-white text-[40px] md:text-[52px]">
              Your crop health workspace
            </h1>

            <p className="mt-6 max-w-[520px] text-[14px] leading-7 text-[#c0d2c7]">
              Welcome back, {firstName}. A clear view of your crop disease
              predictions, field context and recent activity Ã¢â‚¬â€ all in one place.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <button
                onClick={onPrediction}
                className="group flex items-center gap-3 rounded-xl bg-[#f7f5ec] px-6 py-4 text-[12px] font-bold text-[#092d23] shadow-lg transition duration-300 hover:-translate-y-1 hover:bg-white"
              >
                Prepare an Observation
                <Icon name="arrow" size={16} />
              </button>

              <button
                onClick={onHistory}
                className="rounded-xl border border-white/25 px-6 py-4 text-[12px] font-semibold text-white transition hover:bg-white/10"
              >
                View History
              </button>
            </div>

            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-[11px] text-[#b0cbbb]">
              <span className="flex items-center gap-2">
                <Icon name="scan" size={15} />
                Leaf image analysis
              </span>
              <span className="flex items-center gap-2">
                <Icon name="cloud" size={15} />
                Environmental context
              </span>
              <span className="flex items-center gap-2">
                <Icon name="activity" size={15} />
                AI insights
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[420px]">
            <div className="absolute inset-8 rounded-full bg-[#4d9367]/20 blur-[70px]" />
            <div className="relative overflow-hidden rounded-[26px] border border-white/15 bg-[#123f32]/80 p-5 shadow-2xl backdrop-blur-sm md:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[9px] font-bold tracking-[0.2em] text-[#9bc8aa]">
                    AGROFUSIONAI
                  </div>
                  <h3 className="mt-2 text-[19px] font-semibold text-white">
                    Field intelligence
                  </h3>
                  <p className="mt-1 text-[11px] text-[#b2cdbb]">
                    Visual data meets environmental context
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-[#b6d8bf]">
                  <Icon name="sparkles" size={19} />
                </div>
              </div>

              <div className="my-3">
                <video
  src="/videos/field-intelligence.mp4"
  autoPlay
  loop
  muted
  playsInline
  preload="auto"
  aria-label="Farmers working in a green agricultural field with a tractor"
  className="block aspect-video w-full rounded-2xl bg-[#061f18] object-cover"
/>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  ["IMAGE", "Visual input"],
                  ["CONTEXT", "Field data"],
                  ["MODEL", "AI output"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/10 bg-white/[0.06] px-2 py-3"
                  >
                    <div className="text-[9px] font-bold tracking-[0.12em] text-[#a6cbb2]">
                      {label}
                    </div>
                    <div className="mt-1 text-[10px] font-semibold text-white">
                      {value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FIELD INTELLIGENCE */}
      <section className="bg-[#f7f5ec] px-5 py-14 md:px-8 md:py-16">
        <div className="mx-auto max-w-[1100px]">
          <div className="max-w-[650px]">
            <div className="text-[10px] font-bold tracking-[0.2em] text-[#668573]">
              YOUR FIELD INTELLIGENCE, TOGETHER
            </div>
            <h2 className="mt-4 text-[32px] font-semibold leading-tight tracking-[-0.04em] text-[#092d23] md:text-[38px]">
              Understand your crop health at a glance.
            </h2>
            <p className="mt-4 text-[13px] leading-7 text-[#718078]">
              A summary of the prediction records saved in your current browser.
            </p>
          </div>

          <div className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-2">
            {[
              {
                label: "Predictions",
                value: String(stats.total),
                detail: "Saved prediction records",
                icon: "scan" as IconName,
              },
              {
                label: "Disease detections",
                value: String(stats.diseases),
                detail: "Disease classifications",
                icon: "activity" as IconName,
              },
              {
                label: "Healthy results",
                value: String(stats.healthy),
                detail: "Healthy classifications",
                icon: "check" as IconName,
              },
              {
                label: "Average confidence",
                value: stats.total ? `${stats.average.toFixed(1)}%` : "Ã¢â‚¬â€",
                detail: "Across saved predictions",
                icon: "chart" as IconName,
              },
            ].map((item, index) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.07, duration: 0.4 }}
                className="group min-h-[210px] rounded-[20px] border border-[#e9e5d9] bg-white p-6 shadow-[0_5px_24px_rgba(9,45,35,0.035)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_35px_rgba(9,45,35,0.09)]"
              >
                <div className="flex items-center justify-between">
                  <div className="text-[12px] font-semibold text-[#65766b]">
                    {item.label}
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf2e9] text-[#276044] transition group-hover:bg-[#092d23] group-hover:text-white">
                    <Icon name={item.icon} size={18} />
                  </div>
                </div>
                <div className="mt-7 text-[38px] font-semibold tracking-[-0.04em] text-[#092d23]">
                  {item.value}
                </div>
                <div className="mt-1 text-[11px] text-[#89948b]">
                  {item.detail}
                </div>
              </motion.div>
            ))}
          </div>

          {/* PREDICTION ACTIVITY */}
          <section className="mt-8 rounded-[22px] border border-[#e9e5d9] bg-white p-6 shadow-[0_5px_24px_rgba(9,45,35,0.035)] md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-[10px] font-bold tracking-[0.18em] text-[#718879]">
                  ACTIVITY OVERVIEW
                </div>
                <h3 className="mt-2 text-[22px] font-semibold tracking-[-0.025em] text-[#092d23]">
                  Prediction activity
                </h3>
                <p className="mt-2 text-[12px] text-[#89948b]">
                  {activityRange === 7
                    ? "Your last seven days of recorded predictions."
                    : "Your last 30 days of recorded predictions."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-xl bg-[#f2f2e9] p-1">
                  {([7, 30] as const).map(range => (
                    <button
                      key={range}
                      onClick={() => setActivityRange(range)}
                      className={`rounded-lg px-4 py-2 text-[10px] font-bold transition ${
                        activityRange === range
                          ? "bg-[#092d23] text-white shadow-sm"
                          : "text-[#66796d] hover:bg-white"
                      }`}
                    >
                      {range} days
                    </button>
                  ))}
                </div>
                <button
                  onClick={onAnalytics}
                  className="rounded-lg border border-[#e4e6dc] px-4 py-2 text-[10px] font-bold text-[#276044] transition hover:bg-[#f5f5ed]"
                >
                  Analytics
                </button>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="mt-7 flex min-h-[210px] flex-col items-center justify-center rounded-xl bg-[#f8f7f1] text-center">
                <Icon name="activity" size={28} />
                <p className="mt-3 text-[13px] font-semibold text-[#294b39]">
                  Awaiting your first prediction
                </p>
                <p className="mt-1 text-[11px] text-[#879188]">
                  Your activity chart will appear here when you start analysing crops.
                </p>
              </div>
            ) : (
              <div className="mt-7 h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient
                        id="predictionGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#32815a" stopOpacity={0.24} />
                        <stop offset="100%" stopColor="#32815a" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#eceee5" strokeDasharray="4 4" vertical={false} />
                    <XAxis
                      dataKey="date"
                      interval={activityRange === 30 ? 4 : 0}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#82938a", fontSize: 10 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#82938a", fontSize: 10 }}
                      width={28}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e3e7dc",
                        fontSize: 11,
                      }}
                      formatter={(value) => [value ?? 0, "Predictions"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="predictions"
                      stroke="#276044"
                      strokeWidth={2.5}
                      fill="url(#predictionGradient)"
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>
      </section>

      {/* RECENT OBSERVATIONS */}
      <section className="bg-[#123f32] px-5 py-16 text-white md:px-8 md:py-20">
        <div className="mx-auto max-w-[1100px]">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="text-[10px] font-bold tracking-[0.2em] text-[#a7c9b3]">
                YOUR SAVED RECORDS
              </div>
              <h2 className="mt-3 text-[32px] font-semibold tracking-[-0.04em] md:text-[38px]">
                Recent observations
              </h2>
              <p className="mt-3 max-w-[550px] text-[13px] leading-7 text-[#c0d5c6]">
                Review your latest crop disease prediction results and confidence scores.
              </p>
            </div>

            <button
              onClick={onHistory}
              className="rounded-xl border border-white/25 px-5 py-3 text-[11px] font-semibold text-white transition hover:bg-white/10"
            >
              View all history Ã¢â€ â€™
            </button>
          </div>

          <div className="mt-10 overflow-hidden rounded-[28px] border border-white/10 bg-[#092d23] shadow-[0_20px_60px_rgba(0,0,0,0.14)]">
            {recentHistory.length === 0 ? (
              <div className="flex min-h-[230px] flex-col items-center justify-center px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-[#a9cbb4]">
                  <Icon name="leaf" size={25} />
                </div>
                <h3 className="mt-5 text-[18px] font-semibold text-white">
                  Your workspace is ready
                </h3>
                <p className="mt-2 max-w-md text-[12px] leading-6 text-[#b0c9b9]">
                  No assessments have been saved yet. Prepare your first crop observation to see results here.
                </p>
                <button
                  onClick={onPrediction}
                  className="mt-5 rounded-xl bg-[#f7f5ec] px-5 py-3 text-[11px] font-bold text-[#092d23] transition hover:bg-white"
                >
                  Prepare a Prediction Ã¢â€ â€™
                </button>
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {recentHistory.map(item => (
                  <div
                    key={item.id}
                    className="group flex flex-wrap items-center gap-5 px-6 py-6 transition duration-300 hover:bg-white/[0.07] md:px-8 md:py-7"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1b513d] text-[#c4dfc9] transition duration-300 group-hover:bg-[#286448]">
                      <Icon name="leaf" size={19} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold text-white">
                        {formatDisease(item.disease)}
                      </div>
                      <div className="mt-1 text-[11px] text-[#a9c3b2]">
                        {item.cropType || "Crop observation"} Ã‚Â· {new Date(item.date).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="inline-flex rounded-full border border-[#8bc69a]/20 bg-[#8bc69a]/10 px-3 py-1 text-[14px] font-bold text-[#d3e6d5]">
                        {item.confidence.toFixed(1)}%
                      </div>
                      <div className="mt-1 text-[9px] tracking-[0.12em] text-[#a9c3b2]">
                        CONFIDENCE
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  onClick={onHistory}
                  className="w-full px-6 py-4 text-left text-[11px] font-bold text-[#c4dfc9] transition hover:bg-white/[0.06]"
                >
                  Explore all saved observations Ã¢â€ â€™
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-[#f7f5ec] px-5 py-14 md:px-8 md:py-16">
        <div className="mx-auto grid max-w-[1100px] gap-8 lg:grid-cols-[1.1fr_.9fr]">
          <div className="rounded-[28px] border border-[#e9e5d9] bg-white p-8 shadow-[0_12px_40px_rgba(9,45,35,0.055)] transition duration-300 hover:shadow-[0_18px_48px_rgba(9,45,35,0.09)] md:p-10">
            <div className="text-[10px] font-bold tracking-[0.18em] text-[#718879]">
              THE AGROFUSIONAI PROCESS
            </div>
            <h2 className="mt-3 text-[27px] font-semibold leading-tight tracking-[-0.035em] text-[#092d23]">
              From field input to AI prediction.
            </h2>
            <p className="mt-3 text-[12px] leading-6 text-[#7a887e]">
              A multimodal workflow designed to support crop disease assessment.
            </p>

            <div className="mt-7 space-y-3">
              <ProcessRow
                number="01"
                icon="upload"
                title="Upload Media"
                description="Upload a clear crop leaf photograph for AI analysis."
              />
              <ProcessRow
                number="02"
                icon="refresh"
                title="Context Fusion"
                description="Combine the image with available environmental information."
              />
              <ProcessRow
                number="03"
                icon="scan"
                title="Diagnostic Prediction"
                description="Receive disease classification, confidence and decision-support information."
              />
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[28px] bg-[#092d23] p-8 text-white shadow-[0_18px_48px_rgba(9,45,35,0.16)] transition duration-300 hover:shadow-[0_24px_60px_rgba(9,45,35,0.22)] md:p-10">
            <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-[#286448]/30 blur-[70px]" />
            <div className="relative">
              <div className="text-[10px] font-bold tracking-[0.18em] text-[#a7c9b3]">
                CROP DISEASE PREDICTION
              </div>
              <h2 className="mt-4 text-[29px] font-semibold leading-tight tracking-[-0.035em]">
                Your next crop insight starts here.
              </h2>
              <p className="mt-4 text-[12px] leading-7 text-[#bfd2c5]">
                Bring leaf imagery and field context together to explore crop health with AgroFusionAI.
              </p>

              <div className="mt-7 space-y-3">
                {[
                  ["Leaf image", "Visual information"],
                  ["Environmental data", "Field conditions"],
                  ["AI classification", "Prediction results"],
                ].map(([title, description], index) => (
                  <div
                    key={title}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-3"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#24563e] text-[10px] font-bold text-[#d4e8d8]">
                      0{index + 1}
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold">{title}</div>
                      <div className="mt-1 text-[10px] text-[#b0c9b9]">
                        {description}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={onPrediction}
                className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-[#f7f5ec] px-5 py-4 text-[11px] font-bold text-[#092d23] transition hover:-translate-y-0.5 hover:bg-white"
              >
                Prepare a Prediction
                <Icon name="arrow" size={15} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
}

// --------------------------------------------------
// PROCESS ROW
// --------------------------------------------------

function ProcessRow({
  number,
  icon,
  title,
  description,
}: {
  number: string;
  icon: IconName;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[#dfe8dd] bg-[#f5f8f3] p-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#177146] text-[11px] font-bold text-white">
        {number}
      </div>

      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#37805a]">
        <Icon name={icon} size={18} />
      </div>

      <div className="min-w-0">
        <div className="text-xs font-bold text-[#214333]">
          {title}
        </div>

        <div className="mt-1 text-[10px] leading-4 text-[#7a9084]">
          {description}
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// PREDICTION PAGE
// --------------------------------------------------

function PredictionPage({
  selectedFile,
  previewUrl,
  fileInputRef,
  environmentMode,
  environment,
  cropType,
  symptoms,
  loading,
  prediction,
  error,
  onFileChange,
  onRemoveFile,
  onEnvironmentModeChange,
  onEnvironmentChange,
  onCropTypeChange,
  onSymptomsChange,
  onSubmit,
}: {
  selectedFile: File | null;
  previewUrl: string;
  fileInputRef: { current: HTMLInputElement | null };
  environmentMode: EnvironmentMode;
  environment: EnvironmentData;
  cropType: string;
  symptoms: string;
  loading: boolean;
  prediction: PredictionRecord | null;
  error: string;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: () => void;
  onEnvironmentModeChange: (mode: EnvironmentMode) => void;
  onEnvironmentChange: (key: keyof EnvironmentData, value: string) => void;
  onCropTypeChange: (value: string) => void;
  onSymptomsChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  return (
    <div className="space-y-8 prediction-workspace">

      <section className="relative overflow-hidden rounded-[28px] border border-[#dbe4d9] bg-white p-7 shadow-[0_12px_35px_rgba(24,57,40,0.055)] md:p-9">
        <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-[#e6f2e3] blur-3xl" />

        <div className="relative">
          <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
            MULTIMODAL DISEASE ANALYSIS
          </div>

          <h2 className="mt-2 text-[30px] font-bold tracking-tight text-[#173728] md:text-[34px]">
            Analyze a crop leaf
          </h2>

          <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[#71867c]">
            Upload a leaf image and provide environmental context when
            available. The AI model will process the submitted information.
          </p>
        </div>
      </section>

      <form
        onSubmit={onSubmit}
        className="grid gap-6 xl:grid-cols-[1fr_.95fr]"
      >
        <div className="space-y-8 prediction-workspace">

          {/* IMAGE UPLOAD */}
          <section className="rounded-[28px] border border-[#dbe4d9] bg-white p-7 shadow-[0_10px_30px_rgba(24,57,40,0.045)] transition-shadow duration-300 hover:shadow-[0_14px_36px_rgba(24,57,40,0.075)] md:p-9">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
                  01 Ãƒâ€šÃ‚Â· CROP IMAGE
                </div>

                <h3 className="mt-2 text-[20px] font-bold tracking-tight text-[#173728]">
                  Upload leaf photograph
                </h3>
              </div>

              {selectedFile && (
                <button
                  type="button"
                  onClick={onRemoveFile}
                  className="flex items-center gap-2 rounded-lg border border-[#e1d8d4] px-3 py-2 text-[11px] font-semibold text-[#9b4c42]"
                >
                  <Icon name="trash" size={14} />
                  Remove
                </button>
              )}
            </div>

            {!previewUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-6 flex min-h-[310px] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#cbdcc9] bg-[#f7faf6] px-6 text-center transition hover:border-[#7eaa8e] hover:bg-[#f1f7ef]"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e8f3e8] text-[#28774e]">
                  <Icon name="upload" size={27} />
                </div>

                <div className="mt-5 text-[15px] font-bold text-[#234333]">
                  Upload crop leaf image
                </div>

                <div className="mt-2 max-w-sm text-[11px] leading-5 text-[#80948a]">
                  Choose a clear image of the affected leaf for
                  multimodal analysis.
                </div>

                <div className="mt-5 rounded-lg bg-[#176b45] px-4 py-2.5 text-[11px] font-bold text-white">
                  Choose Image
                </div>
              </button>
            ) : (
              <div className="mt-6 overflow-hidden rounded-2xl border border-[#dbe6d8] bg-[#f7faf6]">
                <img
                  src={previewUrl}
                  alt="Selected crop leaf"
                  className="max-h-[400px] w-full object-contain"
                />

                <div className="border-t border-[#dbe6d8] bg-white px-5 py-4">
                  <div className="truncate text-xs font-bold text-[#284839]">
                    {selectedFile?.name}
                  </div>

                  <div className="mt-1 text-[10px] text-[#82938a]">
                    Ready for AI analysis
                  </div>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onFileChange}
              className="hidden"
            />
          </section>

          {/* CROP TYPE */}
          <section className="rounded-[28px] border border-[#dbe4d9] bg-white p-7 shadow-[0_10px_30px_rgba(24,57,40,0.045)] transition-shadow duration-300 hover:shadow-[0_14px_36px_rgba(24,57,40,0.075)] md:p-9">
            <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
              02 ? CROP INFORMATION
            </div>

            <h3 className="mt-2 text-[20px] font-bold tracking-tight text-[#173728]">
              Select crop type
            </h3>

            <p className="mt-2 text-[11px] leading-5 text-[#82938a]">
              Choose the crop shown in your uploaded image. AgroFusionAI
              will compare it with the crop category predicted by the model.
            </p>

            <select
              value={cropType}
              onChange={e => onCropTypeChange(e.target.value)}
              required
              className="mt-5 w-full rounded-xl border border-[#d9e3d7] bg-[#fafcf9] px-4 py-3 text-xs font-semibold text-[#284839] outline-none transition-all duration-200 focus:border-[#5c9870] focus:ring-4 focus:ring-[#dcebdd]/80"
            >
              <option value="">Select crop</option>
              <option value="Apple">Apple</option>
              <option value="Blueberry">Blueberry</option>
              <option value="Cherry">Cherry</option>
              <option value="Corn">Corn</option>
              <option value="Grape">Grape</option>
              <option value="Orange">Orange</option>
              <option value="Peach">Peach</option>
              <option value="Bell Pepper">Bell Pepper</option>
              <option value="Potato">Potato</option>
              <option value="Raspberry">Raspberry</option>
              <option value="Soybean">Soybean</option>
              <option value="Squash">Squash</option>
              <option value="Strawberry">Strawberry</option>
              <option value="Tomato">Tomato</option>
            </select>

            <p className="mt-3 text-[10px] leading-5 text-[#82938a]">
              Crop options reflect the 14 crop categories currently
              represented in the existing PlantVillage model.
            </p>
          </section>

          {/* SYMPTOMS */}
          <section className="rounded-[28px] border border-[#dbe4d9] bg-white p-7 shadow-[0_10px_30px_rgba(24,57,40,0.045)] transition-shadow duration-300 hover:shadow-[0_14px_36px_rgba(24,57,40,0.075)] md:p-9">
            <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
              OPTIONAL INPUT
            </div>

            <h3 className="mt-2 text-[20px] font-bold tracking-tight text-[#173728]">
              Visible symptoms
            </h3>

            <p className="mt-2 text-[11px] leading-5 text-[#82938a]">
              Add any symptoms you have noticed on the crop.
            </p>

            <textarea
              value={symptoms}
              onChange={e => onSymptomsChange(e.target.value)}
              placeholder="Describe visible symptoms such as spots, discoloration, curling, lesions..."
              rows={5}
              maxLength={1000}
              className="mt-5 w-full resize-none rounded-xl border border-[#d9e3d7] bg-[#fafcf9] px-4 py-3 text-xs outline-none transition-all duration-200 focus:border-[#5c9870] focus:ring-4 focus:ring-[#dcebdd]/80"
            />

            <p className="mt-2 text-[10px] leading-5 text-[#82938a]">
              Symptoms are saved as supporting diagnostic context. They
              are not currently an input to the trained prediction model.
            </p>
          </section>
        </div>

        <div className="space-y-8 prediction-workspace">

          {/* ENVIRONMENT */}
          <section className="rounded-[28px] border border-[#dbe4d9] bg-white p-7 shadow-[0_10px_30px_rgba(24,57,40,0.045)] transition-shadow duration-300 hover:shadow-[0_14px_36px_rgba(24,57,40,0.075)] md:p-9">
            <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
              02 Ãƒâ€šÃ‚Â· ENVIRONMENT
            </div>

            <h3 className="mt-2 text-[20px] font-bold tracking-tight text-[#173728]">
              Environmental context
            </h3>

            <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[#f0f5ef] p-1">
              <button
                type="button"
                onClick={() => onEnvironmentModeChange("automatic")}
                className={`rounded-lg px-3 py-3 text-[11px] font-bold ${
                  environmentMode === "automatic"
                    ? "bg-white text-[#176b45] shadow-sm"
                    : "text-[#71877b]"
                }`}
              >
                Automatic
              </button>

              <button
                type="button"
                onClick={() => onEnvironmentModeChange("manual")}
                className={`rounded-lg px-3 py-3 text-[11px] font-bold ${
                  environmentMode === "manual"
                    ? "bg-white text-[#176b45] shadow-sm"
                    : "text-[#71877b]"
                }`}
              >
                Manual
              </button>
            </div>

            {environmentMode === "automatic" ? (
              <div className="mt-6 rounded-2xl border border-[#dbe8d9] bg-[#f5f9f4] p-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e2f0e2] text-[#317950]">
                    <Icon name="refresh" size={19} />
                  </div>

                  <div>
                    <div className="text-[13px] font-bold text-[#284839]">
                      Automatic environment mode
                    </div>

                    <p className="mt-1 text-[11px] leading-5 text-[#7b9186]">
                      Environmental context is handled by the existing
                      backend prediction workflow. Actual data availability
                      depends on the backend configuration.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <EnvironmentInput
                  label="Temperature"
                  unit="Ãƒâ€šÃ‚Â°C"
                  icon="thermometer"
                  value={environment.temperature}
                  onChange={v => onEnvironmentChange("temperature", v)}
                />

                <EnvironmentInput
                  label="Humidity"
                  unit="%"
                  icon="droplet"
                  value={environment.humidity}
                  onChange={v => onEnvironmentChange("humidity", v)}
                />

                <EnvironmentInput
                  label="Rainfall"
                  unit="mm"
                  icon="cloud"
                  value={environment.rainfall}
                  onChange={v => onEnvironmentChange("rainfall", v)}
                />

                <EnvironmentInput
                  label="Wind Speed"
                  unit="m/s"
                  icon="wind"
                  value={environment.wind_speed}
                  onChange={v => onEnvironmentChange("wind_speed", v)}
                />

                <EnvironmentInput
                  label="Soil pH"
                  unit=""
                  icon="soil"
                  value={environment.soil_ph}
                  onChange={v => onEnvironmentChange("soil_ph", v)}
                />

                <EnvironmentInput
                  label="Soil Moisture"
                  unit="%"
                  icon="droplet"
                  value={environment.soil_moisture}
                  onChange={v => onEnvironmentChange("soil_moisture", v)}
                />

                <EnvironmentInput
                  label="Nitrogen"
                  unit="mg/kg"
                  icon="leaf"
                  value={environment.nitrogen}
                  onChange={v => onEnvironmentChange("nitrogen", v)}
                />
              </div>
            )}
          </section>

          {error && (
            <div className="rounded-2xl border border-[#f0cfc9] bg-[#fff6f4] p-4 text-xs leading-5 text-[#9a4036]">
              <strong>Prediction error:</strong> {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#176b45] px-5 py-4 text-[13px] font-bold text-white shadow-[0_10px_24px_rgba(23,107,69,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#115b3a] hover:shadow-[0_14px_28px_rgba(23,107,69,0.26)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Analyzing crop...
              </>
            ) : (
              <>
                Run Multimodal Prediction
                <Icon name="arrow" size={17} />
              </>
            )}
          </button>

        </div>
      </form>

      {prediction && (
        <div className="mt-8">
          <PredictionResult prediction={prediction} />
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// ENVIRONMENT INPUT
// --------------------------------------------------

function EnvironmentInput({
  label,
  unit,
  icon,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  icon: IconName;
  value?: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-[#60786c]">
        <span className="text-[#3c805b]">
          <Icon name={icon} size={14} />
        </span>
        {label}
      </div>

      <div className="relative">
        <input
          type="number"
          step="any"
          value={value ?? ""}
          onChange={e => onChange(e.target.value)}
          className="w-full rounded-xl border border-[#d9e3d7] bg-[#fafcf9] px-3 py-3 pr-14 text-xs font-medium text-[#284839] outline-none transition-all duration-200 focus:border-[#5c9870] focus:ring-4 focus:ring-[#dcebdd]/80"
        />

        {unit && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#82948a]">
            {unit}
          </span>
        )}
      </div>
    </label>
  );
}

// --------------------------------------------------
// PREDICTION RESULT
// --------------------------------------------------

function Leaf3DViewer({
  prediction,
}: {
  prediction: PredictionRecord;
}) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [autoRotate, setAutoRotate] = useState(true);

  const dimensions = prediction.leaf_model_dimensions;
  const regions = prediction.infection_analysis?.regions ?? [];

  useEffect(() => {
    let cancelled = false;

    setScene(null);
    setLoadError("");

    if (!prediction.leaf_model_url) {
      return;
    }

    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    if (!token) {
      setLoadError("Please log in again to load your 3D leaf model.");
      return;
    }

    setLoading(true);

    const loader = new GLTFLoader();

    fetch(`${API_BASE_URL}${prediction.leaf_model_url}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async response => {
        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "The 3D leaf model could not be found."
              : `Unable to load the 3D model (${response.status}).`
          );
        }

        return response.arrayBuffer();
      })
      .then(buffer => new Promise<THREE.Group>((resolve, reject) => {
        loader.parse(
          buffer,
          "",
          gltf => resolve(gltf.scene.clone(true) as THREE.Group),
          error => reject(error)
        );
      }))
      .then(object => {
        if (!cancelled) {
          setScene(object);
        }
      })
      .catch(error => {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load the 3D leaf model."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [prediction.leaf_model_url]);

  const markerPositions = dimensions
    ? regions
        .filter(region =>
          region.uv &&
          Number.isFinite(region.uv.u) &&
          Number.isFinite(region.uv.v)
        )
        .map(region => {
          const scale =
            3.6 / Math.max(dimensions.width, dimensions.height, 1);

          const worldWidth = dimensions.width * scale;
          const worldHeight = dimensions.height * scale;

          const u = Math.max(0, Math.min(1, region.uv!.u));
          const v = Math.max(0, Math.min(1, region.uv!.v));

          const x = (u - 0.5) * worldWidth;
          const y = (v - 0.5) * worldHeight;

          const normalizedX = x / Math.max(worldWidth / 2, 0.001);
          const normalizedY = y / Math.max(worldHeight, 0.001);

          const z =
            0.16 * (1 - normalizedX ** 2) +
            0.025 * Math.sin(normalizedY * Math.PI * 2) +
            0.045;

          return {
            region,
            position: [x, y, z] as [number, number, number],
          };
        })
    : [];

  const mostFocusedRegion = [...markerPositions].sort(
    (a, b) => (b.region.mean_attention ?? 0) - (a.region.mean_attention ?? 0)
  )[0] ?? null;

  return (
    <section className="mt-6 overflow-hidden rounded-[28px] border border-[#dbe4d9] bg-white shadow-[0_18px_45px_rgba(24,57,40,0.075)]">
      <div className="border-b border-[#e0eade] bg-gradient-to-r from-[#f0f6ee] to-[#f8faf6] px-7 py-6 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold tracking-[0.16em] text-[#658576]">
              AGROFUSIONAI / VISUAL DIAGNOSTICS
            </div>
            <h3 className="mt-2 text-lg font-bold text-[#193b2a]">
              Interactive leaf analysis
            </h3>
            <p className="mt-1 text-[11px] leading-5 text-[#789085]">
              Explore the reconstructed version of your uploaded leaf.
            </p>
          </div>

          <span className="rounded-full border border-[#d7e5d7] bg-white px-3 py-2 text-[10px] font-bold text-[#34734f]">
            {scene ? "3D MODEL READY" : "LEAF MODEL"}
          </span>
        </div>
      </div>

      <div className="p-5">
        {loading && (
          <div className="rounded-2xl bg-[#f5f8f3] px-5 py-12 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#d8e7d9] border-t-[#258052]" />
            <p className="mt-4 text-xs font-semibold text-[#527062]">
              Loading your 3D leaf reconstruction...
            </p>
          </div>
        )}

        {!loading && loadError && (
          <div className="rounded-2xl border border-[#f0dfd6] bg-[#fff9f6] p-5">
            <p className="text-sm font-bold text-[#965b45]">
              3D model unavailable
            </p>
            <p className="mt-2 text-xs leading-5 text-[#8b7468]">
              {loadError}
            </p>
            <p className="mt-2 text-[10px] leading-5 text-[#9b887d]">
              Your disease prediction and other diagnostic results remain available.
            </p>
          </div>
        )}

        {!loading && !loadError && !prediction.leaf_model_url && (
          <div className="rounded-2xl bg-[#f5f8f3] p-6 text-center">
            <p className="text-sm font-bold text-[#284839]">
              3D reconstruction was not generated
            </p>
            <p className="mt-2 text-xs leading-5 text-[#789085]">
              The disease prediction is still available. A 3D model may not
              be available for this image.
            </p>
          </div>
        )}

        {!loading && !loadError && prediction.leaf_model_url && !dimensions && (
          <div className="rounded-2xl bg-[#f5f8f3] p-6 text-center">
            <p className="text-sm font-bold text-[#284839]">
              Model dimensions unavailable
            </p>
            <p className="mt-2 text-xs text-[#789085]">
              Please generate a new prediction to receive the complete 3D analysis.
            </p>
          </div>
        )}

        {!loading && scene && dimensions && (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.75fr)_minmax(280px,0.8fr)]">
            <div>
              <div className="overflow-hidden rounded-[24px] border border-[#dce8d9] bg-gradient-to-br from-[#eef5eb] to-[#f8faf6] shadow-inner">
                <div className="flex items-center justify-between border-b border-[#e0e9dd] px-4 py-3">
                  <span className="text-[10px] font-bold tracking-[0.1em] text-[#557565]">
                    INTERACTIVE MODEL
                  </span>
                  <span className="text-[9px] text-[#82958a]">
                    Drag to rotate Ãƒâ€šÃ‚Â· Scroll to zoom
                  </span>
                
                  <button
                    type="button"
                    onClick={() => setAutoRotate(current => !current)}
                    className="ml-3 rounded-lg border border-[#cbdcc9] bg-white px-3 py-2 text-[10px] font-bold text-[#286344] transition hover:bg-[#edf5ed]"
                  >
                    {autoRotate ? "? Pause rotation" : "? Resume rotation"}
                  </button>
</div>

                <div className="h-[540px] w-full">
                  <Canvas
                    camera={{
                      position: [0, 0, 5],
                      fov: 45,
                    }}
                    dpr={[1, 1.5]}
                  >
                    <ambientLight intensity={1.5} />
                    <directionalLight
                      position={[3, 4, 5]}
                      intensity={2}
                    />
                    <directionalLight
                      position={[-3, -2, -3]}
                      intensity={0.7}
                    />

                    <primitive object={scene} />


                    {markerPositions.map((item, index) => {

                      return (
                        <group
                          key={`${item.region.label}-callout-${index}`}
                          position={item.position}
                        >
                          <mesh>
                            <sphereGeometry args={[0.045, 20, 20]} />
                            <meshStandardMaterial
                              color="#f2a93b"
                              emissive="#c97816"
                              emissiveIntensity={0.8}
                            />
                          </mesh>
                        </group>
                      );
                    })}


                    <OrbitControls
                      autoRotate={autoRotate}
                      autoRotateSpeed={1.1}
                      enableDamping
                      enablePan
                      enableZoom
                      minDistance={2}
                      maxDistance={9}
                      target={[0, 0, 0]}
                    />
                  </Canvas>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-[#71877b]">
                <span>ÃƒÂ°Ã…Â¸Ã¢â‚¬â€œÃ‚Â± Drag to rotate</span>
                <span>Scroll to zoom</span>
                <span>Use controls to inspect the leaf</span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-[#e0e9dd] p-4">
                <div className="text-[10px] font-bold tracking-[0.12em] text-[#71877b]">
                  ATTENTION OVERVIEW
                </div>

                <div className="mt-3 text-3xl font-bold text-[#234333]">
                  {prediction.infection_analysis?.estimated_attention_area_percent?.toFixed(2) ?? "0.00"}%
                </div>

                <p className="mt-1 text-[10px] text-[#82958a]">
                  Estimated model-attention coverage
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-[#e7eee5] pt-3">
                  <span className="text-[11px] text-[#71877b]">
                    Attention candidates
                  </span>
                  <span className="text-sm font-bold text-[#284839]">
                    {regions.length}
                  </span>
                </div>
              </div>

              <div>
                <div className="mb-3 text-[10px] font-bold tracking-[0.12em] text-[#71877b]">
                  MOST FOCUSED AREA
                </div>

                {mostFocusedRegion ? (
                  <div className="rounded-2xl border-2 border-[#e5c78f] bg-[#fffbf2] p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-[#704719]">
                        {mostFocusedRegion.region.label}
                      </span>
                      <span className="rounded-full bg-[#f6e7c8] px-3 py-1.5 text-sm font-extrabold text-[#895b19]">
                        {((mostFocusedRegion.region.mean_attention ?? 0) * 100).toFixed(1)}%
                      </span>
                    </div>

                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eee3cf]">
                      <div
                        className="h-full rounded-full bg-[#d49a3b]"
                        style={{
                          width: `${Math.max(0, Math.min(100, (mostFocusedRegion.region.mean_attention ?? 0) * 100))}%`
                        }}
                      />
                    </div>

                    <p className="mt-3 text-[11px] leading-5 text-[#806b4d]">
                      This is the region receiving the highest attention from the AI model. Inspect this area carefully.
                    </p>
                    <p className="mt-2 text-[10px] text-[#927f63]">
                      Leaf area: {mostFocusedRegion.region.leaf_area_percent?.toFixed(2) ?? "0.00"}%
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#f5f8f3] p-4 text-[11px] leading-5 text-[#789085]">
                    No distinct high-attention area was identified for this prediction.
                  </div>
                )}

                {markerPositions.length > 1 && (
                  <div className="mt-4">
                    <div className="mb-2 text-[10px] font-bold tracking-[0.1em] text-[#71877b]">
                      OTHER ATTENTION AREAS
                    </div>
                    <div className="space-y-2">
                      {markerPositions
                        .filter(item => item !== mostFocusedRegion)
                        .sort((a, b) =>
                          (b.region.mean_attention ?? 0) -
                          (a.region.mean_attention ?? 0)
                        )
                        .map((item, index) => (
                          <div
                            key={`${item.region.label}-other-${index}`}
                            className="flex items-center justify-between rounded-xl border border-[#e2e9df] bg-[#fbfcfa] p-3"
                          >
                            <span className="text-[11px] font-semibold text-[#315340]">
                              {item.region.label}
                            </span>
                            <span className="text-[10px] font-bold text-[#95621f]">
                              {((item.region.mean_attention ?? 0) * 100).toFixed(1)}%
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#f0e4ce] bg-[#fffbf3] p-3">
                <div className="text-[10px] font-bold text-[#956b32]">
                  IMPORTANT INTERPRETATION
                </div>
                <p className="mt-2 text-[10px] leading-5 text-[#8a785e]">
                  {prediction.infection_analysis?.disclaimer ??
                    "Highlighted areas represent model attention, not confirmed infection boundaries."}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
function PredictionResult({
  prediction,
}: {
  prediction: PredictionRecord;
}) {
  const healthy = isHealthyDisease(prediction.disease);

  return (
    <section className="overflow-hidden rounded-[28px] border border-[#dbe4d9] bg-white shadow-[0_18px_45px_rgba(24,57,40,0.075)]">

      <div className="bg-gradient-to-br from-[#073d2b] via-[#0b5038] to-[#092d23] px-7 py-7 text-white md:px-9">
        <div className="text-[9px] font-bold tracking-[0.18em] text-[#83bda2]">
          AI DIAGNOSTIC RESULT
        </div>

        <div className="mt-2 text-2xl font-bold tracking-tight md:text-[28px]">
          {healthy ? "Healthy crop result" : "Disease detected"}
        </div>
      </div>

      <div className="p-6">
        <div className="rounded-[24px] border border-[#e0ebdd] bg-gradient-to-br from-[#f5f9f3] to-[#edf5eb] p-6 md:p-7">
          <div className="text-[10px] font-semibold tracking-[0.12em] text-[#70877b]">
            PREDICTED CONDITION
          </div>

          <div className="mt-2 text-2xl font-extrabold tracking-tight text-[#193b2a] md:text-[30px]">
            {formatDisease(prediction.disease)}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${getSeverityClass(prediction.severity)}`}
            >
              {prediction.severity}
            </span>

            <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-[#527062]">
              Confidence {prediction.confidence.toFixed(2)}%
            </span>
          </div>
        </div>

        {(prediction.cropType || prediction.predictedCrop) && (
          <div className="mt-5 rounded-2xl border border-[#dfe8dd] bg-white p-5 shadow-[0_5px_18px_rgba(24,57,40,0.025)]">
            <div className="text-[10px] font-bold tracking-[0.12em] text-[#70877b]">
              CROP VERIFICATION
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[#f4f8f2] p-3">
                <div className="text-[9px] font-semibold text-[#82938a]">
                  SELECTED CROP
                </div>
                <div className="mt-1 text-sm font-bold text-[#284839]">
                  {prediction.cropType || "Not provided"}
                </div>
              </div>

              <div className="rounded-lg bg-[#f4f8f2] p-3">
                <div className="text-[9px] font-semibold text-[#82938a]">
                  MODEL CROP
                </div>
                <div className="mt-1 text-sm font-bold text-[#284839]">
                  {prediction.predictedCrop || "Unavailable"}
                </div>
              </div>
            </div>

            {prediction.cropMatch === true && (
              <div className="mt-3 rounded-lg border border-[#cfe5d2] bg-[#f0f8ef] px-3 py-2 text-[11px] font-semibold text-[#287448]">
                Crop category matches the model prediction.
              </div>
            )}

            {prediction.cropMatch === false && (
              <div className="mt-3 rounded-lg border border-[#efd7bd] bg-[#fff8ef] px-3 py-3 text-[11px] leading-5 text-[#94602b]">
                <strong>Crop mismatch detected.</strong> The selected crop
                differs from the crop category predicted by the model.
                Please verify the uploaded image and crop selection.
              </div>
            )}

            {prediction.symptoms && (
              <div className="mt-3 border-t border-[#e5ece3] pt-3">
                <div className="text-[9px] font-bold tracking-[0.1em] text-[#82938a]">
                  RECORDED SYMPTOMS
                </div>
                <p className="mt-1 text-xs leading-5 text-[#587064]">
                  {prediction.symptoms}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-[0.12em] text-[#71877b]">
              MODEL CONFIDENCE
            </span>

            <span className={`text-xs font-bold ${getConfidenceClass(prediction.confidence)}`}>
              {prediction.confidence.toFixed(2)}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-[#e7eee5]">
            <div
              className="h-full rounded-full bg-[#258052]"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(0, prediction.confidence)
                )}%`,
              }}
            />
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-[#dfe8dd] bg-white p-5 shadow-[0_5px_18px_rgba(24,57,40,0.025)]">
          <div className="text-[10px] font-bold tracking-[0.12em] text-[#70877b]">
            RECOMMENDATION
          </div>

          <p className="mt-2 text-xs leading-6 text-[#587064]">
            {prediction.recommendation}
          </p>
        </div>

        <div className="mt-5 rounded-2xl border border-[#dfe8dd] bg-white p-5 shadow-[0_5px_18px_rgba(24,57,40,0.025)]">
          <div className="text-[10px] font-bold tracking-[0.12em] text-[#70877b]">
            AI VISUAL EXPLANATION
          </div>

          {prediction.gradcam_url ? (
            <>
              <div className="mt-2 text-xs font-bold text-[#284839]">
                Grad-CAM model attention
              </div>

              <p className="mt-1 text-[11px] leading-5 text-[#789085]">
                Highlighted regions show areas that contributed to
                the model prediction. This is a model-attention
                visualization, not a precise disease segmentation map.
              </p>

              <div className="mt-4 overflow-hidden rounded-[22px] border border-[#dbe6d8] bg-gradient-to-br from-[#f5f9f3] to-[#edf4eb] p-2">
                <img
                  src={prediction.gradcam_url}
                  alt="Grad-CAM explanation"
                  className="w-full object-contain"
                />
              </div>
            </>
          ) : (
            <p className="mt-2 text-[11px] leading-5 text-[#789085]">
              Grad-CAM visualization could not be generated for this prediction.
            </p>
          )}
        </div>

        <Leaf3DViewer prediction={prediction} />
      </div>
    </section>
  );
}

// --------------------------------------------------
// HISTORY PAGE
// --------------------------------------------------

function HistoryPage({
  history,
  onClear,
  onNewPrediction,
}: {
  history: PredictionRecord[];
  onClear: () => void;
  onNewPrediction: () => void;
}) {
  const healthyCount = history.filter(item =>
    isHealthyDisease(item.disease)
  ).length;

  const diseaseCount = history.length - healthyCount;

  const summaryCards = [
    {
      label: "TOTAL PREDICTIONS",
      value: history.length,
      detail: "Saved observations",
      icon: "list" as IconName,
    },
    {
      label: "DISEASE DETECTIONS",
      value: diseaseCount,
      detail: "Non-healthy results",
      icon: "activity" as IconName,
    },
    {
      label: "HEALTHY RESULTS",
      value: healthyCount,
      detail: "Healthy crop observations",
      icon: "check" as IconName,
    },
  ];

  return (
    <div className="space-y-8 prediction-workspace">
      <section className="relative overflow-hidden rounded-[28px] border border-[#dbe4d9] bg-white p-7 shadow-[0_12px_35px_rgba(24,57,40,0.055)] md:p-9">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="text-[10px] font-bold tracking-[0.2em] text-[#658576]">
              RECORDED DIAGNOSTICS
            </div>

            <h2 className="mt-3 font-['Inter_Tight'] text-[30px] font-semibold tracking-tight text-[#092d23] md:text-[38px]">
              Prediction history
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[#778c82]">
              Review your previous crop disease assessments, confidence scores
              and diagnostic results in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {history.length > 0 && (
              <button
                onClick={() => {
                  if (
                    window.confirm(
                      "Are you sure you want to clear your prediction history?"
                    )
                  ) {
                    onClear();
                  }
                }}
                className="rounded-xl border border-[#e1d7d4] px-5 py-3 text-xs font-bold text-[#9a4c43] transition-all duration-300 hover:border-[#d7b8b1] hover:bg-[#fff7f5]"
              >
                Clear History
              </button>
            )}

            <button
              onClick={onNewPrediction}
              className="flex items-center gap-2 rounded-xl bg-[#092d23] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-[#092d23]/10 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#164d38]"
            >
              New Prediction
              <Icon name="arrow" size={14} />
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summaryCards.map(item => (
          <div
            key={item.label}
            className="rounded-[24px] border border-[#dbe4d9] bg-white p-6 shadow-[0_10px_30px_rgba(24,57,40,0.035)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_35px_rgba(24,57,40,0.075)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-[0.13em] text-[#71877b]">
                {item.label}
              </span>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#edf5eb] text-[#34734f]">
                <Icon name={item.icon} size={19} />
              </span>
            </div>

            <div className="mt-5 font-['Inter_Tight'] text-4xl font-semibold tracking-tight text-[#092d23]">
              {item.value}
            </div>

            <p className="mt-2 text-xs text-[#82938a]">
              {item.detail}
            </p>
          </div>
        ))}
      </div>

      {history.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-[#cfdccd] bg-white px-6 py-16 text-center shadow-sm md:py-20">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e9f3e8] text-[#377b56]">
            <Icon name="list" size={25} />
          </div>

          <h3 className="mt-6 font-['Inter_Tight'] text-2xl font-semibold text-[#092d23]">
            No prediction history
          </h3>

          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#81938a]">
            Your previous crop disease assessments will appear here after you
            run your first prediction.
          </p>

          <button
            onClick={onNewPrediction}
            className="mt-7 rounded-xl bg-[#092d23] px-6 py-3 text-xs font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#164d38]"
          >
            Prepare a Prediction
          </button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-[28px] border border-[#dbe4d9] bg-white shadow-[0_14px_40px_rgba(24,57,40,0.055)]">
          <div className="flex flex-col gap-2 border-b border-[#e5ece3] px-6 py-6 md:flex-row md:items-center md:justify-between md:px-8">
            <div>
              <h3 className="font-['Inter_Tight'] text-xl font-semibold text-[#092d23]">
                All observations
              </h3>
              <p className="mt-1 text-xs text-[#82938a]">
                Your saved prediction records
              </p>
            </div>

            <span className="w-fit rounded-full bg-[#edf5eb] px-4 py-2 text-[11px] font-bold text-[#34734f]">
              {history.length} Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b border-[#e1e9df] bg-gradient-to-r from-[#edf4eb] to-[#f7faf5] text-left">
                  {["DATE", "CONDITION", "CONFIDENCE", "SEVERITY", "IMAGE"].map(heading => (
                    <th
                      key={heading}
                      className="px-6 py-5 text-[10px] font-bold tracking-[0.14em] text-[#71877b]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {history.map(item => (
                  <tr
                    key={item.id}
                    className="border-b border-[#e7eee5] last:border-0 transition-colors duration-200 hover:bg-[#f7faf6]"
                  >
                    <td className="whitespace-nowrap px-6 py-5 text-xs text-[#71877b]">
                      {new Date(item.date).toLocaleString()}
                    </td>

                    <td className="px-6 py-5">
                      <div className="max-w-[280px] text-sm font-semibold text-[#234333]">
                        {formatDisease(item.disease)}
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <span className={`text-sm font-bold ${getConfidenceClass(item.confidence)}`}>
                        {item.confidence.toFixed(2)}%
                      </span>
                    </td>

                    <td className="px-6 py-5">
                      <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${getSeverityClass(item.severity)}`}>
                        {item.severity}
                      </span>
                    </td>

                    <td className="max-w-[180px] truncate px-6 py-5 text-xs text-[#82938a]" title={item.imageName}>
                      {item.imageName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
// ANALYTICS PAGE
// --------------------------------------------------

function AnalyticsPage({
  history,
  stats,
}: {
  history: PredictionRecord[];
  stats: {
    total: number;
    diseases: number;
    healthy: number;
    average: number;
  };
}) {
  const diseaseCounts = useMemo(() => {
    const map = new Map<string, number>();

    history.forEach(item => {
      const name = formatDisease(item.disease);
      map.set(name, (map.get(name) || 0) + 1);
    });

    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({
        name,
        value,
      }));
  }, [history]);

  const trendData = useMemo(() => {
    const days: {
      date: string;
      predictions: number;
    }[] = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      const count = history.filter(item => {
        const itemDate = new Date(item.date);
        return itemDate >= date && itemDate < nextDay;
      }).length;

      days.push({
        date: date.toLocaleDateString("en", {
          weekday: "short",
        }),
        predictions: count,
      });
    }

    return days;
  }, [history]);

  const weeklyTotal = trendData.reduce((sum, day) => sum + day.predictions, 0);
  const peakDay = trendData.reduce(
    (best, day) => day.predictions > best.predictions ? day : best,
    { date: "—", predictions: 0 }
  );
  const dailyAverage = (weeklyTotal / 7).toFixed(1);

  return (
    <div className="space-y-9 prediction-workspace">

      <section className="relative overflow-hidden rounded-[30px] border border-[#dbe4d9] bg-gradient-to-br from-white via-white to-[#f1f6ef] p-8 shadow-[0_16px_45px_rgba(24,57,40,0.065)] transition-all duration-500 hover:shadow-[0_20px_50px_rgba(24,57,40,0.09)] md:p-10">
        <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
          MODEL USAGE OVERVIEW
        </div>

        <h2 className="mt-2 font-['Inter_Tight'] text-[32px] font-semibold tracking-tight text-[#092d23] md:text-[38px]">
          Prediction analytics
        </h2>

        <p className="mt-2 text-xs text-[#778c82]">
          Statistics calculated from the prediction records stored in this browser.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AnalyticsStatCard
          label="PREDICTIONS"
          value={String(stats.total)}
          description="Total recorded"
          icon="scan"
        />

        <AnalyticsStatCard
          label="DISEASE RESULTS"
          value={String(stats.diseases)}
          description="Detected conditions"
          icon="info"
        />

        <AnalyticsStatCard
          label="HEALTHY RESULTS"
          value={String(stats.healthy)}
          description="Healthy classifications"
          icon="check"
        />

        <AnalyticsStatCard
          label="AVG CONFIDENCE"
          value={stats.total ? `${stats.average.toFixed(2)}%` : "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â"}
          description="Across predictions"
          icon="chart"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]">

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#dce8dc] bg-white p-5 shadow-sm">
            <p className="text-[9px] font-bold tracking-[0.15em] text-[#81958a]">UNIQUE CONDITIONS</p>
            <p className="mt-2 text-2xl font-bold text-[#123d2c]">{diseaseCounts.length}</p>
            <p className="mt-1 text-[10px] text-[#82938a]">Different classifications</p>
          </div>

          <div className="rounded-2xl border border-[#dce8dc] bg-white p-5 shadow-sm">
            <p className="text-[9px] font-bold tracking-[0.15em] text-[#81958a]">TOP DETECTION</p>
            <p className="mt-2 truncate text-lg font-bold text-[#123d2c]">{diseaseCounts[0]?.name || "No data"}</p>
            <p className="mt-1 text-[10px] text-[#82938a]">{diseaseCounts[0]?.value || 0} recorded cases</p>
          </div>

          <div className="rounded-2xl border border-[#dce8dc] bg-white p-5 shadow-sm">
            <p className="text-[9px] font-bold tracking-[0.15em] text-[#81958a]">DISEASE SHARE</p>
            <p className="mt-2 text-2xl font-bold text-[#123d2c]">{stats.total ? ((stats.diseases / stats.total) * 100).toFixed(1) : "0.0"}%</p>
            <p className="mt-1 text-[10px] text-[#82938a]">Of all predictions</p>
          </div>

          <div className="rounded-2xl border border-[#dce8dc] bg-white p-5 shadow-sm">
            <p className="text-[9px] font-bold tracking-[0.15em] text-[#81958a]">HEALTHY SHARE</p>
            <p className="mt-2 text-2xl font-bold text-[#123d2c]">{stats.total ? ((stats.healthy / stats.total) * 100).toFixed(1) : "0.0"}%</p>
            <p className="mt-1 text-[10px] text-[#82938a]">Healthy classifications</p>
          </div>
        </div>
        {/* DISEASE DISTRIBUTION */}
        <section className="relative overflow-hidden rounded-[30px] border border-[#dbe4d9] bg-gradient-to-br from-white via-white to-[#f1f6ef] p-8 shadow-[0_16px_45px_rgba(24,57,40,0.065)] transition-all duration-500 hover:shadow-[0_20px_50px_rgba(24,57,40,0.09)] md:p-10">
          <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
            CONDITION DISTRIBUTION
          </div>

          <h3 className="mt-2 font-['Inter_Tight'] text-[23px] font-semibold tracking-tight text-[#092d23]">
            Recorded classifications
          </h3>

          {diseaseCounts.length === 0 ? (
            <div className="mt-8 rounded-2xl bg-[#f6f9f5] p-10 text-center text-xs text-[#81938a]">
              Run predictions to populate analytics.
            </div>
          ) : (
            <div className="mt-5 grid items-center gap-4 md:grid-cols-[1fr_1fr]">
              <div className="h-[250px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={diseaseCounts}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={95}
                      paddingAngle={3}
                    >
                      {diseaseCounts.map((item, index) => (
                        <Cell
                          key={item.name}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #dce7da",
                        fontSize: 11,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-3">
                {diseaseCounts.map((item, index) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          CHART_COLORS[index % CHART_COLORS.length],
                      }}
                    />

                    <div className="min-w-0 flex-1 truncate text-[10px] font-semibold text-[#526d5e]">
                      {item.name}
                    </div>

                    <div className="text-[10px] font-bold text-[#294b39]">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* MODEL PERFORMANCE */}
        <section className="relative overflow-hidden rounded-[30px] border border-[#256249] xl:col-span-2 bg-gradient-to-br from-[#092d23] via-[#0b4935] to-[#123f32] p-8 text-white shadow-[0_18px_45px_rgba(9,45,35,0.20)] transition-all duration-500 hover:shadow-[0_24px_55px_rgba(9,45,35,0.27)] md:p-9">
          <div className="text-[10px] font-bold tracking-[0.18em] text-[#83bda2]">
            MODEL PERFORMANCE
          </div>

          <h3 className="mt-2 text-[21px] font-bold">
            Evaluation results
          </h3>

          <p className="mt-3 text-[11px] leading-5 text-[#a7c7b8]">
            Evaluation metrics from the trained multimodal model.
          </p>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <div className="rounded-[22px] border border-white/10 bg-white/[0.07] p-6 transition-all duration-300 hover:bg-white/[0.11]">
              <div className="flex items-center justify-between gap-3">
                <div className="text-[10px] font-bold tracking-[0.14em] text-[#a7cbb7]">
                  TEST ACCURACY
                </div>
                <span className="rounded-full border border-[#80b99a]/30 bg-[#80b99a]/10 px-3 py-1 text-[9px] font-semibold text-[#a9d9bd]">
                  Classification
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between">
                <div className="font-['Inter_Tight'] text-[36px] font-bold tracking-tight text-white md:text-[40px]">
                  99.3248%
                </div>
                <div className="pb-2 text-[10px] text-[#a7c7b8]">
                  Test score
                </div>
              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-[#63b88a] to-[#b4e3bd]" style={{ width: "99.3248%" }} />
              </div>
            </div>

            <div className="rounded-[22px] border border-white/10 bg-white/[0.07] p-6 transition-all duration-300 hover:bg-white/[0.11]">
              <div className="flex items-center justify-between gap-3">
                <div className="text-[10px] font-bold tracking-[0.14em] text-[#a7cbb7]">
                  TEST MACRO F1
                </div>
                <span className="rounded-full border border-[#80b99a]/30 bg-[#80b99a]/10 px-3 py-1 text-[9px] font-semibold text-[#a9d9bd]">
                  Balanced metric
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between">
                <div className="font-['Inter_Tight'] text-[36px] font-bold tracking-tight text-white md:text-[40px]">
                  98.9173%
                </div>
                <div className="pb-2 text-[10px] text-[#a7c7b8]">
                  Test score
                </div>
              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-[#63b88a] to-[#b4e3bd]" style={{ width: "98.9173%" }} />
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#dce8dc] bg-white p-5 shadow-sm">
          <p className="text-[9px] font-bold tracking-[0.15em] text-[#81958a]">7-DAY TOTAL</p>
          <p className="mt-2 text-3xl font-bold text-[#123d2c]">{weeklyTotal}</p>
          <p className="mt-1 text-[10px] text-[#82938a]">Predictions recorded this week</p>
        </div>

        <div className="rounded-2xl border border-[#dce8dc] bg-white p-5 shadow-sm">
          <p className="text-[9px] font-bold tracking-[0.15em] text-[#81958a]">PEAK ACTIVITY</p>
          <p className="mt-2 text-3xl font-bold text-[#123d2c]">{peakDay.date}</p>
          <p className="mt-1 text-[10px] text-[#82938a]">{peakDay.predictions} predictions on this day</p>
        </div>

        <div className="rounded-2xl border border-[#dce8dc] bg-white p-5 shadow-sm">
          <p className="text-[9px] font-bold tracking-[0.15em] text-[#81958a]">DAILY AVERAGE</p>
          <p className="mt-2 text-3xl font-bold text-[#123d2c]">{dailyAverage}</p>
          <p className="mt-1 text-[10px] text-[#82938a]">Predictions per day · 7 days</p>
        </div>
      </div>
      {/* ACTIVITY CHART */}
      <section className="relative overflow-hidden rounded-[30px] border border-[#dbe4d9] bg-gradient-to-br from-white via-white to-[#f1f6ef] p-8 shadow-[0_16px_45px_rgba(24,57,40,0.065)] transition-all duration-500 hover:shadow-[0_20px_50px_rgba(24,57,40,0.09)] md:p-10">
        <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
          PREDICTION ACTIVITY
        </div>

        <h3 className="mt-2 font-['Inter_Tight'] text-[23px] font-semibold tracking-tight text-[#092d23]">
          Last seven days
        </h3>

        <div className="mt-7 h-[300px] w-full rounded-[22px] border border-[#edf1eb] bg-[#fbfcfa] p-3 md:p-5">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData}>
              <defs>
                <linearGradient
                  id="analyticsGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#32815a"
                    stopOpacity={0.22}
                  />
                  <stop
                    offset="100%"
                    stopColor="#32815a"
                    stopOpacity={0.01}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#e8eee6"
                strokeDasharray="4 4"
                vertical={false}
              />

              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#82938a", fontSize: 10 }}
              />

              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#82938a", fontSize: 10 }}
              />

              <Tooltip
                cursor={{ stroke: "#8caf98", strokeDasharray: "4 4" }}
                contentStyle={{
                  borderRadius: 16,
                  border: "1px solid #dce7da",
                  backgroundColor: "#ffffff",
                  boxShadow: "0 12px 30px rgba(24,57,40,0.10)",
                  fontSize: 12,
                  padding: "12px 16px",
                }}
                labelStyle={{
                  color: "#294b39",
                  fontWeight: 700,
                  marginBottom: 5,
                }}
                formatter={(value) => [`${value ?? 0} predictions`, "Activity"]}
              />

              <Area
                type="monotone"
                dataKey="predictions"
                name="Predictions"
                stroke="#28734d"
                strokeWidth={3}
                strokeLinecap="round"
                fill="url(#analyticsGradient)"
                activeDot={{ r: 7, fill: "#28734d", stroke: "#ffffff", strokeWidth: 3 }}
                dot={{ r: 4, fill: "#ffffff", stroke: "#32815a", strokeWidth: 2 }}
                animationDuration={900}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

// --------------------------------------------------
// ABOUT PAGE
// --------------------------------------------------

function AboutPage() {
  const technologies = [
    { name: "React", detail: "Interactive frontend" },
    { name: "TypeScript", detail: "Type-safe application" },
    { name: "Tailwind CSS", detail: "Responsive UI styling" },
    { name: "Python", detail: "AI and backend logic" },
    { name: "FastAPI", detail: "Prediction API services" },
    { name: "PyTorch", detail: "Deep learning framework" },
    { name: "OpenCV", detail: "Image processing" },
    { name: "Three.js", detail: "3D leaf visualization" },
  ];

  const workflow = [
    {
      number: "01",
      title: "Image Input",
      description: "Upload a crop leaf image for visual feature extraction and disease analysis.",
    },
    {
      number: "02",
      title: "Environmental Data",
      description: "Combine temperature, humidity, rainfall, wind speed and soil parameters.",
    },
    {
      number: "03",
      title: "AI Processing",
      description: "The hybrid CNN-Transformer model processes visual and environmental features using late fusion.",
    },
    {
      number: "04",
      title: "Prediction Results",
      description: "Receive a disease classification, confidence information and decision-support recommendations.",
    },
  ];

  return (
    <div className="space-y-7 prediction-workspace">

      {/* PROJECT HERO */}
      <section className="relative overflow-hidden rounded-[32px] border border-[#dbe4d9] bg-gradient-to-br from-white via-white to-[#edf4eb] shadow-[0_18px_50px_rgba(24,57,40,0.09)]">
        <div className="grid lg:grid-cols-[1.15fr_.85fr]">
          <div className="p-8 md:p-12 lg:p-14">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d7e5d6] bg-[#f3f8f1] px-4 py-2 text-[10px] font-bold tracking-[0.14em] text-[#3a7354]">
              <span className="h-2 w-2 rounded-full bg-[#32815a]" />
              AI-POWERED AGRICULTURE
            </div>

            <h2 className="mt-6 max-w-2xl font-['Inter_Tight'] text-[36px] font-semibold leading-[1.08] tracking-tight text-[#092d23] md:text-[48px]">
              Crop Disease Prediction Using Multimodal Data
            </h2>

            <p className="mt-6 max-w-2xl text-[13px] leading-7 text-[#647c70]">
              AgroFusionAI is an intelligent agricultural decision-support
              system that combines crop leaf imagery with environmental
              information to support crop disease prediction through
              multimodal artificial intelligence.
            </p>

            <div className="mt-7 flex flex-wrap gap-2">
              {["Multimodal AI", "CNN-Transformer", "Deep Learning", "Computer Vision", "Smart Agriculture"].map(item => (
                <span key={item} className="rounded-full border border-[#d7e5d6] bg-[#f3f8f1] px-4 py-2 text-[10px] font-bold text-[#3a7354]">
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#e0eade] bg-white/80 p-4">
                <p className="text-[9px] font-bold tracking-wider text-[#81958a]">TEST ACCURACY</p>
                <p className="mt-2 text-[23px] font-bold text-[#176b45]">99.32%</p>
              </div>
              <div className="rounded-2xl border border-[#e0eade] bg-white/80 p-4">
                <p className="text-[9px] font-bold tracking-wider text-[#81958a]">MACRO F1</p>
                <p className="mt-2 text-[23px] font-bold text-[#176b45]">98.92%</p>
              </div>
              <div className="col-span-2 rounded-2xl border border-[#e0eade] bg-white/80 p-4 sm:col-span-1">
                <p className="text-[9px] font-bold tracking-wider text-[#81958a]">PROJECT FOCUS</p>
                <p className="mt-2 text-[15px] font-bold text-[#176b45]">Crop Health AI</p>
              </div>
            </div>
          </div>

          <div className="relative flex min-h-[340px] items-center justify-center overflow-hidden bg-gradient-to-br from-[#123f32] via-[#092d23] to-[#061f18] p-8 md:p-10">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
            <div className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full border border-white/10" />
            <div className="relative w-full max-w-[380px]">
              <LeafViewer />
              <div className="mt-5 text-center text-white">
                <div className="font-['Inter_Tight'] text-[28px] font-semibold tracking-tight">
                  AgroFusionAI
                </div>
                <div className="mt-2 text-[10px] tracking-[0.2em] text-[#86bca3]">
                  MULTIMODAL AG-TECH
                </div>
                <p className="mt-3 text-[11px] text-[#b4d0c0]">
                  Connecting visual intelligence with environmental context
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROJECT OVERVIEW */}
      <section className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
        <div className="rounded-[28px] border border-[#dbe4d9] bg-white p-7 shadow-sm md:p-9">
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">PROJECT OVERVIEW</p>
          <h3 className="mt-3 text-[25px] font-bold tracking-tight text-[#123d2c]">
            Bringing multiple data sources together
          </h3>
          <p className="mt-4 text-[12px] leading-7 text-[#71867c]">
            Traditional image-based classification mainly relies on visible
            leaf patterns. AgroFusionAI extends this approach by combining
            image features with environmental conditions. This multimodal
            approach provides additional context to the prediction process
            and supports more informative agricultural decision-making.
          </p>
        </div>

        <div className="rounded-[28px] border border-[#dbe4d9] bg-gradient-to-br from-[#f2f7ef] to-[#e7f0e5] p-7 md:p-9">
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">PROJECT OBJECTIVES</p>
          <div className="mt-5 space-y-4">
            {[
              "Analyse crop leaf images using computer vision.",
              "Integrate environmental and soil information.",
              "Apply multimodal deep learning for prediction.",
              "Present understandable results and recommendations.",
            ].map((item, index) => (
              <div key={item} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d7e9d8] text-[10px] font-bold text-[#28734d]">
                  {index + 1}
                </span>
                <p className="text-[11px] leading-6 text-[#496657]">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section className="rounded-[30px] border border-[#dbe4d9] bg-white p-7 shadow-sm md:p-10">
        <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
          SYSTEM WORKFLOW
        </div>
        <h3 className="mt-2 font-['Inter_Tight'] text-[26px] font-semibold text-[#092d23]">
          How AgroFusionAI works
        </h3>
        <p className="mt-3 max-w-2xl text-[12px] leading-6 text-[#71867c]">
          From crop image and environmental inputs to AI-powered prediction results.
        </p>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {workflow.map((step, index) => (
            <div key={step.number} className="relative rounded-[22px] border border-[#e0eade] bg-gradient-to-br from-[#f8fbf7] to-[#edf4eb] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[25px] font-bold text-[#b1cbb5]">{step.number}</span>
                <span className="h-2 w-2 rounded-full bg-[#32815a]" />
              </div>
              <h4 className="mt-5 text-[14px] font-bold text-[#234333]">{step.title}</h4>
              <p className="mt-2 text-[11px] leading-6 text-[#71867c]">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MODEL ARCHITECTURE */}
      <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#092d23] via-[#0b4935] to-[#123f32] p-7 text-white shadow-[0_18px_45px_rgba(9,45,35,0.17)] md:p-10">
        <div className="text-[10px] font-bold tracking-[0.18em] text-[#83bda2]">
          AI MODEL ARCHITECTURE
        </div>
        <h3 className="mt-2 text-[25px] font-bold">Hybrid CNN-Transformer with late fusion</h3>
        <p className="mt-3 max-w-3xl text-[12px] leading-7 text-[#b4cfc0]">
          The model combines visual representations from crop images with
          environmental features. The two information streams are integrated
          through a late-fusion approach for multimodal classification.
        </p>

        <div className="mt-8 grid items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-5 text-center">
            <div className="text-[10px] font-bold tracking-wider text-[#9cc8ad]">VISUAL INPUT</div>
            <p className="mt-3 text-[14px] font-bold">CNN Features</p>
            <p className="mt-2 text-[10px] leading-5 text-[#b4cfc0]">Leaf image feature extraction</p>
          </div>
          <div className="hidden text-xl text-[#83bda2] md:block">+</div>
          <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-5 text-center">
            <div className="text-[10px] font-bold tracking-wider text-[#9cc8ad]">CONTEXTUAL INPUT</div>
            <p className="mt-3 text-[14px] font-bold">Transformer Features</p>
            <p className="mt-2 text-[10px] leading-5 text-[#b4cfc0]">Environmental feature processing</p>
          </div>
          <div className="hidden text-xl text-[#83bda2] md:block">→</div>
          <div className="rounded-2xl border border-[#83bda2]/40 bg-[#83bda2]/10 p-5 text-center">
            <div className="text-[10px] font-bold tracking-wider text-[#a9d9bd]">FUSION OUTPUT</div>
            <p className="mt-3 text-[14px] font-bold">Disease Prediction</p>
            <p className="mt-2 text-[10px] leading-5 text-[#b4cfc0]">Combined multimodal representation</p>
          </div>
        </div>
      </section>

      {/* TECHNOLOGY STACK */}
      <section className="rounded-[30px] border border-[#dbe4d9] bg-gradient-to-br from-white to-[#f2f7ef] p-7 shadow-sm md:p-10">
        <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
          TECHNOLOGY ECOSYSTEM
        </div>
        <h3 className="mt-2 text-[26px] font-bold text-[#092d23]">Technologies behind the system</h3>
        <p className="mt-3 text-[12px] leading-6 text-[#71867c]">
          The frontend, backend, machine learning and visualisation layers work together as one application.
        </p>

        <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {technologies.map((tech, index) => (
            <div key={tech.name} className="rounded-2xl border border-[#e0eade] bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-wider text-[#81958a]">TECH {String(index + 1).padStart(2, "0")}</span>
                <span className="h-2 w-2 rounded-full bg-[#77a987]" />
              </div>
              <h4 className="mt-4 text-[15px] font-bold text-[#234333]">{tech.name}</h4>
              <p className="mt-1 text-[10px] text-[#81958a]">{tech.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* KEY CAPABILITIES */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AboutCard
          title="Multimodal prediction"
          icon="scan"
          text="Combines crop leaf imagery with environmental information to provide richer prediction context."
        />
        <AboutCard
          title="Deep learning"
          icon="chart"
          text="Uses a hybrid CNN-Transformer model with late fusion for multimodal classification."
        />
        <AboutCard
          title="Environmental context"
          icon="grid"
          text="Supports temperature, humidity, rainfall, wind speed and soil-related input parameters."
        />
        <AboutCard
          title="Explainable AI"
          icon="leaf"
          text="Supports visual interpretation techniques such as Grad-CAM to help understand model attention."
        />
      </section>

      {/* MODEL EVALUATION */}
      <section className="rounded-[30px] border border-[#dbe4d9] bg-white p-7 shadow-sm md:p-10">
        <div className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">
          MODEL EVALUATION
        </div>
        <h3 className="mt-2 text-[26px] font-bold text-[#092d23]">
          Trained model performance
        </h3>
        <p className="mt-3 text-[12px] leading-6 text-[#71867c]">
          Reported evaluation metrics from the trained multimodal model.
        </p>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <div className="rounded-[24px] border border-[#dce8dc] bg-gradient-to-br from-[#f4f8f2] to-[#eaf3e8] p-7">
            <p className="text-[10px] font-bold tracking-[0.14em] text-[#70877b]">TEST ACCURACY</p>
            <p className="mt-3 text-[38px] font-bold tracking-tight text-[#176b45]">99.3248%</p>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#dce9dc]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#32815a] to-[#8fc49a]" style={{ width: "99.3248%" }} />
            </div>
            <p className="mt-3 text-[10px] text-[#81958a]">Overall classification accuracy</p>
          </div>

          <div className="rounded-[24px] border border-[#dce8dc] bg-gradient-to-br from-[#f4f8f2] to-[#eaf3e8] p-7">
            <p className="text-[10px] font-bold tracking-[0.14em] text-[#70877b]">TEST MACRO F1</p>
            <p className="mt-3 text-[38px] font-bold tracking-tight text-[#176b45]">98.9173%</p>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#dce9dc]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#32815a] to-[#8fc49a]" style={{ width: "98.9173%" }} />
            </div>
            <p className="mt-3 text-[10px] text-[#81958a]">Macro-averaged F1 score</p>
          </div>
        </div>
      </section>

      {/* PROJECT SUMMARY */}
      <section className="relative overflow-hidden rounded-[28px] border border-[#dce8dc] bg-gradient-to-r from-[#edf5eb] via-white to-[#edf5eb] p-7 md:p-9">
        <div className="relative">
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#658576]">OUR PROJECT VISION</p>
          <h3 className="mt-3 max-w-3xl text-[22px] font-bold leading-snug text-[#123d2c] md:text-[27px]">
            Making agricultural disease analysis more informed through multimodal intelligence.
          </h3>
          <p className="mt-3 max-w-3xl text-[12px] leading-7 text-[#71867c]">
            AgroFusionAI brings computer vision, environmental data and deep learning together in a unified crop disease prediction workflow.
          </p>
        </div>
      </section>
    </div>
  );
}

// ABOUT CARD
// --------------------------------------------------

function AboutCard({
  title,
  icon,
  text,
}: {
  title: string;
  icon: IconName;
  text: string;
}) {
  return (
    <section className="rounded-[28px] border border-[#dbe4d9] bg-white p-7 shadow-[0_10px_30px_rgba(24,57,40,0.045)] transition-shadow duration-300 hover:shadow-[0_14px_36px_rgba(24,57,40,0.075)] md:p-9 transition duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(24,57,40,0.06)]">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eaf3e8] text-[#327b55]">
        <Icon name={icon} size={19} />
      </div>

      <h3 className="mt-5 text-[17px] font-bold text-[#234333]">
        {title}
      </h3>

      <p className="mt-2 text-xs leading-6 text-[#71867c]">
        {text}
      </p>
    </section>
  );
}

export default App;

































