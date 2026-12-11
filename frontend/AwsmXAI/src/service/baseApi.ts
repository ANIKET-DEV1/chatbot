import axios from "axios";

export const base_url = import.meta.env.BASE_URL;

const apiClient = axios.create({
  baseURL: base_url,
  withCredentials: true,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.response.use((response) => {
  const contentType = String(response.headers?.["content-type"] ?? "");
  if (
    contentType.includes("text/html") ||
    (typeof response.data === "string" &&
      response.data.trimStart().toLowerCase().startsWith("<!doctype"))
  ) {
    return Promise.reject(
      new Error("Backend API unavailable (received HTML instead of JSON)")
    );
  }
  return response;
});

export default apiClient;
