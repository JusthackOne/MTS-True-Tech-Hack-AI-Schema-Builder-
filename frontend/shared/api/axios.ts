import axios from "axios";
import { useUserStore } from "@/shared/store/userStore";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ? `${process.env.NEXT_PUBLIC_API_URL}/api/` : "http://localhost:8000/api/",
});

api.interceptors.request.use((config) => {
  const userId = useUserStore.getState().userId;
  if (userId) {
    config.headers["X-User-ID"] = userId;
  }
  return config;
});
