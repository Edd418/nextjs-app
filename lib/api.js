import axios from "axios";

// Create an Axios instance with default configuration
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

// This uses the API's login endpoint to authenticate the user and retrieve a Bearer token. The token is then stored in sessionStorage for subsequent requests.
api.interceptors.request.use((config) => {
  const token =
    typeof window !== "undefined"
      ? window.sessionStorage.getItem("myjamjar_token")
      : process.env.NEXT_PUBLIC_API_TOKEN;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }

  if (process.env.NEXT_PUBLIC_WORKSPACE_ID) {
    config.headers["Workspaces-Identifier"] =
      process.env.NEXT_PUBLIC_WORKSPACE_ID;
  }

  if (process.env.NEXT_PUBLIC_INTEGRATION_NAME) {
    config.headers["X-Integration-Name"] =
      process.env.NEXT_PUBLIC_INTEGRATION_NAME;
  }

  return config;
});

// Save the Bearer token and user information in sessionStorage for later use. This allows the application to maintain the user's authenticated state across page reloads.
export function saveAuthSession(token, user = null) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem("myjamjar_token", token);
  if (user) {
    window.sessionStorage.setItem("myjamjar_user", JSON.stringify(user));
  }
  window.dispatchEvent(new Event("auth-change"));
}

// Logging out clears the sessionStorage and removes the Bearer token and user information. It also dispatches an "auth-change" event to notify other parts of the application that the authentication state has changed.
export function clearAuthSession() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem("myjamjar_token");
  window.sessionStorage.removeItem("myjamjar_user");
  window.dispatchEvent(new Event("auth-change"));
}

// This interceptor checks for 401 Unauthorized responses from the API. If such a response is received, it clears the authentication session and redirects the user to the login page, unless the request was for the login or logout endpoints.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    if (
      typeof window === "undefined" &&
      error.response?.status === 429 &&
      config &&
      (config._retryCount || 0) < 2
    ) {
      config._retryCount = (config._retryCount || 0) + 1;
      const retryAfter = Number(error.response.headers?.["retry-after"]) || 60;
      await new Promise((resolve) =>
        setTimeout(resolve, Math.min(retryAfter, 65) * 1000),
      );
      return api(config);
    }

    const requestUrl = config?.url || "";
    if (
      typeof window !== "undefined" &&
      error.response?.status === 401 &&
      !requestUrl.includes("/auth/login") &&
      !requestUrl.includes("/auth/logout")
    ) {
      clearAuthSession();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

// The login function sends the user's credentials to the API's login endpoint and retrieves a Bearer token. It returns the response data, which may include the token and user information.
export async function login(credentials) {
  const response = await api.post("/auth/login", credentials);
  return response.data;
}

// The logout function sends a request to the API's logout endpoint to invalidate the user's session on the server. It then clears the local authentication session, even if the server token has already expired.
export async function logout() {
  try {
    await api.post("/auth/logout");
  } catch {
    // Clear local session even if the server token has already expired
  } finally {
    clearAuthSession();
  }
}

export function apiError(error) {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    return Object.entries(data.errors)
      .map(
        ([field, messages]) =>
          `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`,
      )
      .join(" ");
  }
  return (
    data?.message || error?.message || "The API request could not be completed."
  );
}

export async function pollForSync(route, previousItems, attempts = 6) {
  const previousSnapshot = JSON.stringify(previousItems);
  for (let attempt = 0; attempt < attempts; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    try {
      const res = await api.get(route, { params: { _t: Date.now() } });
      const fresh = responseItems(res);
      if (JSON.stringify(fresh) !== previousSnapshot) {
        return fresh;
      }
    } catch {
      // Keep polling on transient errors
    }
  }
  return null;
}

export function responseItems(response) {
  const body = response?.data;
  return Array.isArray(body) ? body : body?.data || body?.items || [];
}

export function responseMeta(response) {
  return response?.data?.meta || response?.data || {};
}

export default api;
