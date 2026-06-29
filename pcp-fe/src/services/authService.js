import { userApi } from "@/lib/api/client";

export const loginUser = async (credentials) => {
  const { data } = await userApi.post("/auth/login", credentials);

  console.log(data);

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
