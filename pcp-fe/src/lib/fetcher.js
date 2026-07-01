export const fetcher = async (url) => {
  console.log(url);

  const token = localStorage.getItem("token");

  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    },
  });

  if (!response.ok) {
    throw new Error("Something went wrong");
  }

  return response.json();
};
