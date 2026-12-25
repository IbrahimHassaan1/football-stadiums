import express from "express";
import cors from "cors";
import stadiumRoutes from "./routes/stadiums";
import searchRoutes from "./routes/search";
import { prisma } from "./services/db";

const app = express();

app.use(express.json());
app.use(
  cors({
    origin: [
      "https://stadium-web-xyz123.azurewebsites.net",
      "exp://stadium-mobile-xyz123.azurewebsites.net",
    ],
    credentials: true,
  })
);

app.use("/stadiums", stadiumRoutes);
app.use("/stadiums/search", searchRoutes);

app.get("/", (req, res) => {
  res.json({ status: "OK", message: "Stadium API is running" });
});

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`🚀 API listening on http://localhost:${PORT}`);
});

export { prisma };
