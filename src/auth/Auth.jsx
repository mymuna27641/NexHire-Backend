import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import "./Auth.css";
import "../styles/typography.css";
import { getCurrentUser, loginUser, registerUser } from "./authApi";
import { createDemoSession, getDemoUserForCredentials } from "./demoAuth";
import { useAuth } from "./useAuth";
import {
  getHomePathForRole,
  getRegisterRoleOption,
  getViewForRole,
  isDjangoAdminRole,
  REGISTER_ROLE_OPTIONS,
  VIEW_PATHS,
} from "./roles";

const formatApiError = (error, fallback) => {
  const data = error?.data;

  if (!data) return error?.message || fallback;
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(" ");

  if (typeof data === "object") {
    const messages = Object.entries(data)
      .map(([field, value]) => {
        const message = Array.isArray(value)
          ? value.join(" ")
          : typeof value === "object"
            ? JSON.stringify(value)
            : String(value);
        const label = field === "non_field_errors"
          ? ""
          : `${field.replace(/_/g, " ")}: `;

        return `${label}${message}`;
      })
      .filter(Boolean);

    return messages.join(" ") || fallback;
  }

  return fallback;
};

export default function Auth({ mode = "login" }) {
  const navigate = useNavigate();
  const { clearSession, isAuthenticated, login, user } = useAuth();
  const homePath = getHomePathForRole(user?.role);

  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [fullName, setFullName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerRole, setRegisterRole] = useState("");
  const [isRoleDrawerOpen, setIsRoleDrawerOpen] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [registerError, setRegisterError] = useState("");
  const [registerSuccess, setRegisterSuccess] = useState("");

  const selectedRegisterRole = getRegisterRoleOption(registerRole);
  const isRegisterView = mode === "register";

  if (isAuthenticated && homePath) {
    return <Navigate to={homePath} replace />;
  }

  const handleRegisterRoleSelect = (role) => {
    setRegisterRole(role);
    setIsRoleDrawerOpen(false);
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError("");

    if (!usernameOrEmail || !password) {
      setLoginError("Please enter email and password.");
      return;
    }

    try {
      setIsLoading(true);

      const demoUser = getDemoUserForCredentials({
        email: usernameOrEmail.trim(),
        password,
      });

      if (demoUser) {
        const demoSession = createDemoSession(demoUser);
        const nextView = getViewForRole(demoSession.user.role);

        login(demoSession);
        navigate(VIEW_PATHS[nextView], { replace: true });
        return;
      }

      const data = await loginUser({
        email: usernameOrEmail.trim(),
        password,
      });

      const accessToken = data.access || data.access_token;
      const refreshToken = data.refresh || data.refresh_token;

      if (!accessToken) {
        setLoginError("Login successful, but access token was not found.");
        return;
      }

      localStorage.setItem("accessToken", accessToken);
      if (refreshToken) localStorage.setItem("refreshToken", refreshToken);

      let currentUser = data.user || null;
      try {
        currentUser = await getCurrentUser();
      } catch (error) {
        console.warn("Could not load current user:", error.message);
      }

      if (!currentUser?.role) {
        clearSession();
        setLoginError("Login failed. Could not verify your account role.");
        return;
      }

      if (isDjangoAdminRole(currentUser.role)) {
        clearSession();
        setLoginError("Admin access is handled through Django superuser login.");
        return;
      }

      const nextView = getViewForRole(currentUser.role);

      if (!nextView) {
        clearSession();
        setLoginError(`Login failed. Unsupported role: ${currentUser.role}`);
        return;
      }

      login({ accessToken, refreshToken, user: currentUser });
      navigate(VIEW_PATHS[nextView], { replace: true });
    } catch (error) {
      console.error("Login failed:", error.message);
      setLoginError(
        formatApiError(error, "Login failed. Please check your email and password."),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setRegisterError("");
    setRegisterSuccess("");

    if (!fullName || !registerEmail || !registerPassword || !selectedRegisterRole) {
      setRegisterError("Please fill all register fields.");
      return;
    }

    if (registerPassword.length < 6) {
      setRegisterError("Password must be at least 6 characters.");
      return;
    }

    try {
      setIsRegistering(true);
      setIsRoleDrawerOpen(false);

      const accountType = selectedRegisterRole.label;

      await registerUser({
        email: registerEmail.trim(),
        full_name: fullName.trim(),
        role: registerRole,
        password: registerPassword,
      });

      setRegisterSuccess(`${accountType} account created successfully. Please login now.`);
      setFullName("");
      setRegisterEmail("");
      setRegisterPassword("");
      setRegisterRole("");

      setTimeout(() => {
        navigate(VIEW_PATHS.login, { replace: true });
      }, 1500);
    } catch (error) {
      console.error("Register failed:", error.message);
      setRegisterError(
        formatApiError(error, "Registration failed. Please try again with valid information."),
      );
    } finally {
      setIsRegistering(false);
    }
  };

  if (isRegisterView) {
    return (
      <>
        <div className="blob blob1"></div>
        <div className="blob blob2"></div>

        <div className="container register-container">
          <div className="left">
            <div className="left-content">
              <h1>
                Join,
                <br />
                NexHire!
              </h1>

              <p>Start your AI-powered journey.</p>

              <button
                className="register-btn"
                type="button"
                onClick={() => navigate(VIEW_PATHS.login)}
              >
                Back to Login
              </button>
            </div>
          </div>

          <div className="right register-panel">
            <div className="logo">NexHire</div>

            <h1 className="login-title">Register</h1>

            <p className="subtitle">Create your account</p>

            <form onSubmit={handleRegister}>
              <div className="role-drawer">
                <button
                  className={`role-drawer-trigger ${isRoleDrawerOpen ? "open" : ""} ${
                    selectedRegisterRole ? "" : "placeholder"
                  }`}
                  type="button"
                  aria-expanded={isRoleDrawerOpen}
                  aria-haspopup="listbox"
                  onClick={() => setIsRoleDrawerOpen((isOpen) => !isOpen)}
                >
                  <span className="role-trigger-content">
                    {selectedRegisterRole && (
                      <i className={`fa-solid ${selectedRegisterRole.icon}`}></i>
                    )}
                    <strong>{selectedRegisterRole?.label || "Register as"}</strong>
                  </span>
                  <i className="fa-solid fa-chevron-down"></i>
                </button>

                <div
                  className={`role-drawer-menu ${isRoleDrawerOpen ? "open" : ""}`}
                  role="listbox"
                  aria-label="Choose account type"
                  aria-hidden={!isRoleDrawerOpen}
                >
                  {REGISTER_ROLE_OPTIONS.map((option) => (
                    <button
                      className={`role-drawer-option ${
                        registerRole === option.value ? "active" : ""
                      }`}
                      type="button"
                      role="option"
                      aria-selected={registerRole === option.value}
                      tabIndex={isRoleDrawerOpen ? 0 : -1}
                      key={option.value}
                      onClick={() => handleRegisterRoleSelect(option.value)}
                    >
                      <i className={`fa-solid ${option.icon}`}></i>
                      <span>
                        <strong>{option.label}</strong>
                        <small>{option.summary}</small>
                      </span>
                      {registerRole === option.value && (
                        <i className="fa-solid fa-check"></i>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="input-box">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                />
                <i className="fa-solid fa-user"></i>
              </div>

              <div className="input-box">
                <input
                  type="email"
                  placeholder="Email"
                  value={registerEmail}
                  onChange={(event) => setRegisterEmail(event.target.value)}
                />
                <i className="fa-solid fa-envelope"></i>
              </div>

              <div className="input-box">
                <input
                  type="password"
                  placeholder="Password"
                  value={registerPassword}
                  minLength={6}
                  onChange={(event) => setRegisterPassword(event.target.value)}
                />
                <i className="fa-solid fa-lock"></i>
              </div>

              {registerError && (
                <p style={{ color: "red", marginBottom: "12px" }}>
                  {registerError}
                </p>
              )}

              {registerSuccess && (
                <p style={{ color: "green", marginBottom: "12px" }}>
                  {registerSuccess}
                </p>
              )}

              <button className="login-btn" type="submit" disabled={isRegistering}>
                {isRegistering ? "Creating Account..." : "Register"}
              </button>
            </form>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="blob blob1"></div>
      <div className="blob blob2"></div>

      <div
        className="particle"
        style={{ left: "10%", bottom: "-20px", animationDelay: "0s" }}
      ></div>

      <div
        className="particle"
        style={{ left: "30%", bottom: "-20px", animationDelay: "2s" }}
      ></div>

      <div
        className="particle"
        style={{ left: "70%", bottom: "-20px", animationDelay: "4s" }}
      ></div>

      <div
        className="particle"
        style={{ left: "85%", bottom: "-20px", animationDelay: "1s" }}
      ></div>

      <div className="container">
        <div className="left">
          <div className="left-content">
            <h1>
              <br />
              Welcome!
            </h1>

            <p>Start your AI-powered recruitment journey with NexHire.</p>

            <button
              className="register-btn"
              type="button"
              onClick={() => navigate(VIEW_PATHS.register)}
            >
              Create Account
            </button>
          </div>
        </div>

        <div className="right">
          <div className="logo">NexHire</div>

          <h1 className="login-title">Login</h1>

          <form onSubmit={handleLogin}>
            <div className="input-box">
              <input
                type="text"
                placeholder="Email"
                value={usernameOrEmail}
                onChange={(event) => setUsernameOrEmail(event.target.value)}
              />
              <i className="fa-solid fa-user"></i>
            </div>

            <div className="input-box">
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <i className="fa-solid fa-lock"></i>
            </div>

            <div className="forgot">
              <span title="Password reset is not available in the current backend.">
                Forgot password?
              </span>
            </div>

            {loginError && (
              <p style={{ color: "red", marginBottom: "12px" }}>
                {loginError}
              </p>
            )}

            <button className="login-btn" type="submit" disabled={isLoading}>
              {isLoading ? "Authenticating..." : "Login"}
            </button>
          </form>

          <div className="divider">or continue with</div>

          <div className="socials">
            <button
              className="social-btn"
              type="button"
              disabled
              title="Social login is not available in the current backend."
            >
              <i className="fa-brands fa-google"></i>
            </button>

            <button
              className="social-btn"
              type="button"
              disabled
              title="Social login is not available in the current backend."
            >
              <i className="fa-brands fa-facebook-f"></i>
            </button>

            <button
              className="social-btn"
              type="button"
              disabled
              title="Social login is not available in the current backend."
            >
              <i className="fa-brands fa-github"></i>
            </button>

            <button
              className="social-btn"
              type="button"
              disabled
              title="Social login is not available in the current backend."
            >
              <i className="fa-brands fa-linkedin-in"></i>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
