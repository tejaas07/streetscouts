import dotenv from "dotenv";

import app from "./app.js";
import connectDB from "./config/db.js";

dotenv.config();

await connectDB();

const PORT = process.env.PORT || 3005;

app.listen(PORT, () => {
  console.log(`Booking service running on port ${PORT}`);
});
