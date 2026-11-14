import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    Authorization: `Bearer ${process.env.NEXT_PUBLIC_API_TOKEN}`,
    "Workspaces-Identifier": process.env.NEXT_PUBLIC_WORKSPACE_ID,
    "X-Integration-Name": process.env.NEXT_PUBLIC_INTEGRATION_NAME,
  },
});

const API_URL = process.env.NEXT_PUBLIC_API_URL;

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

export default api;
