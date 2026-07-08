import app from "./app.js";

const PORT = process.env.PORT || 8888;

app.listen(PORT, () => {
  console.log(`Config service running on port ${PORT}`);
});
