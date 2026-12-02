$ErrorActionPreference = 'Stop'
$root = 'C:\Users\ankit\OneDrive\Desktop\AgroFusionAI'
$app = Join-Path $root 'frontend\src\App.tsx'
if (-not (Test-Path -LiteralPath $app)) { throw "App.tsx not found: $app" }
$s = Get-Content -LiteralPath $app -Raw

# Do not modify a file unless all expected anchors exist.
$anchors = @('} from "react";', 'function App() {', 'async function handleRegister(', 'function navigate(', 'if (!authUser || !authToken) {')
foreach ($a in $anchors) { if (-not $s.Contains($a)) { throw "Could not find expected section: $a. No changes made." } }
if ($s -match 'async function handleAdminLogin\(' -or $s -match 'if \(isAdminRoute\)') { throw 'Admin integration code already exists or is partially installed. No changes made.' }

$backup = Join-Path (Split-Path $app) 'App.before-admin-integration.tsx'
Copy-Item -LiteralPath $app -Destination $backup -Force

# Imports
$s = $s.Replace('} from "react";', "} from `"react`";`r`n`r`nimport AdminLogin from `"./AdminLogin`";`r`nimport AdminDashboard from `"./AdminDashboard`";")

# Route state and browser Back/Forward handling
$routeCode = @'
function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(
    window.location.pathname.startsWith("/admin")
  );

  useEffect(() => {
    function syncAdminRoute() {
      setIsAdminRoute(window.location.pathname.startsWith("/admin"));
    }
    window.addEventListener("popstate", syncAdminRoute);
    return () => window.removeEventListener("popstate", syncAdminRoute);
  }, []);
'@
$s = $s.Replace('function App() {', $routeCode.TrimEnd())

# Admin login uses the existing shared authentication endpoint and verifies role.
$adminLogin = @'
  async function handleAdminLogin(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    let data: any = null;
    try { data = await response.json(); } catch { data = null; }

    if (!response.ok) {
      throw new Error(data?.detail || "Admin login failed.");
    }

    const token = data?.access_token;
    const user: AuthUser = data?.user;
    if (!token || !user) throw new Error("Invalid login response from server.");
    if (user.role !== "admin") {
      throw new Error("Access denied. This account is not an administrator.");
    }

    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    setAuthToken(token);
    setAuthUser(user);
    window.history.pushState({}, "", "/admin");
    setIsAdminRoute(true);
  }

'@
$s = $s.Replace('  async function handleRegister(', $adminLogin + '  async function handleRegister(')

# Admin back/logout handlers
$adminHandlers = @'
  function handleAdminBack() {
    window.history.pushState({}, "", "/");
    setIsAdminRoute(false);
  }

  function handleAdminLogout() {
    window.history.pushState({}, "", "/admin/login");
    setIsAdminRoute(true);
    handleLogout();
  }

'@
$s = $s.Replace('  function navigate(', $adminHandlers + '  function navigate(')

# Admin route rendering must run after auth restoration and before the normal-user auth guard.
$render = @'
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

'@
$s = $s.Replace('  if (!authUser || !authToken) {', $render + '  if (!authUser || !authToken) {')

# Admin accounts logging in through the regular login screen are sent to the admin route.
$loginEnd = @'
    setAuthToken(token);
    setAuthUser(user);
    setPage("dashboard");
'@
$loginEndNew = @'
    setAuthToken(token);
    setAuthUser(user);
    setPage("dashboard");
    if (user.role === "admin") {
      window.history.pushState({}, "", "/admin");
      setIsAdminRoute(true);
    } else {
      setIsAdminRoute(false);
    }
'@
if (-not $s.Contains($loginEnd)) { throw 'Could not safely locate the end of handleLogin. Restore backup if needed; original App.tsx was not overwritten.' }
$s = $s.Replace($loginEnd, $loginEndNew)

Set-Content -LiteralPath $app -Value $s -Encoding UTF8
Write-Host 'Admin integration applied successfully.' -ForegroundColor Green
Write-Host "Backup saved at: $backup" -ForegroundColor Cyan
Write-Host 'Next run: cd frontend; npm run build' -ForegroundColor Yellow
