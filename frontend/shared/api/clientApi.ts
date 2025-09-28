import { api } from "@/shared/api/axios";

export const createClient = async (id: string) => {
  return await api.post("user/v1/clients", { id });
};

export const getClient = async (id: string) => {
  return await api.get(`user/v1/clients/${id}`).then((res) => res.data);
};

export const deleteClient = async (id: string) => {
  return await api.delete(`user/v1/clients/${id}`);
};
