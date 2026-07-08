import { paymentApi, userApi } from "@/lib/api/client";

export const loginUser = async (credentials) => {
  const { data } = await userApi.post("/auth/login", credentials);

  return data;
};

export const registerUser = async (user) => {
  const payload = {
    name: user.name,
    email: user.email,
    password: user.password,
    roles: [user.role],
  };

  const { data } = await userApi.post("/users", payload);

  return data;
};

export const createPayment = async (payload) => {
  const { data } = await paymentApi.post("/payments", payload);

  return data;
};

export const toggleRole = async (userId, role) => {
  const { data } = await userApi.put(`/users/role/${userId}`, {
    role,
  });

  return data;
};
