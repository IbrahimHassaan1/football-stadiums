import { Router } from "express";
import { prisma } from "../index";

const router = Router();

/* GET all stadiums */
router.get("/", async (req, res) => {
  try {
    const stadiums = await prisma.stadium.findMany();
    res.json(stadiums);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch stadiums" });
  }
});

/* GET single stadium */
router.get("/:id", async (req, res) => {
  try {
    const stadium = await prisma.stadium.findUnique({
      where: { id: Number(req.params.id) },
    });
    if (!stadium) return res.status(404).json({ error: "Stadium not found" });
    res.json(stadium);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch stadium" });
  }
});

export default router;