import { Router } from "express";
import { prisma } from "../services/db";
import { SearchSettings } from "@azure/search-document-db";
import fetch from "node-fetch";

const router = Router();

/**
 * POST /stadiums/search
 * Body: { query: string, language?: string }
 * Returns paginated list of matching stadiums.
 */
router.post("/", async (req, res) => {
  const { query, language } = req.body as { query: string; language?: string };
  if (!query || query.trim().length === 0) {
    return res.status(400).json({ error: "Search query is required" });
  }

  try {
    // 1️⃣ Build a simple keyword query
    const keywords = query
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s]/g, "")
      .trim()
      .split(/\s+/)
      .join(" ");

    // 2️⃣ Simple PostgreSQL “ILIKE” search (fallback if Search Service unavailable)
    const dbQuery = {
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
        { country: { contains: query, mode: "insensitive" } },
        // also search description fields if needed
        { description: { contains: query, mode: "insensitive" } },
      ],
    };

    // If Azure Cognitive Search config exists, prefer it:
    const subscriptionKey = process.env.AZURE_SEARCH_KEY;
    const indexName = process.env.AZURE_SEARCH_INDEX;
    if (subscriptionKey && indexName) {
      // Build Azure Search request
      const endpoint = `${process.env.AZURE_SEARCH_ENDPOINT}/${indexName}/search`;
      const params = new URLSearchParams({
        "api-version": "2023-11-01",
        "searchMode": "semantic",
        "docsPerPage": "10",
        "highlightPreTag": "<em>",
        "highlightPostTag": "</em>",
      });

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Ocp-Apim-Subscription-Key": subscriptionKey,
        },
        body: JSON.stringify({
          search: query,
          filter: language ? `language eq '${language}'` : undefined,
          select: [
            "id",
            "name",
            "city",
            "country",
            "imageUrl",
            "description",
            "description_{lang}",
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`Azure Search error: ${await response.text()}`);
      }

      const data = await response.json();
      const results = data.value.map((doc: any) => ({
        id: doc.id,
        name: doc.name,
        city: doc.city,
        country: doc.country,
        imageUrl: doc.imageUrl,
        description: doc.description,
        description_localized: doc[`description_${language}`] || doc.description,
        score: doc.score,
      }));

      // Pagination helpers (optional)
      const nextLink = data.nextSep ? `${endpoint}?${data.nextSep}` : undefined;
      return res.json({
        results,
        nextLink,
        count: results.length,
      });
    } else {
      // Fallback to simple DB query (with pagination)
      const page = Math.max(1, parseInt(req.body.page as string) || 1);
      const pageSize = Math.min(20, parseInt(req.body.size as string) || 10);
      const offset = (page - 1) * pageSize;

      const dbResults = await prisma.$queryRawRaw<
        {
          id: number;
          name: string;
          city: string;
          country: string;
          imageUrl: string | null;
          description: string;
        }
      >`SELECT * FROM "Stadium"
        WHERE
          name ILIKE ${`%${query}%`} OR
          city ILIKE ${`%${query}%`} OR
          country ILIKE ${`%${query}%`} OR
          description ILIKE ${`%${query}%`}
        ORDER BY name
        LIMIT ${pageSize}
        OFFSET ${offset};`;

      const results = dbResults as any[];
      return res.json({
        results,
        count: results.length,
      });
    }
  } catch (err: any) {
    console.error("[Search] Error:", err);
    return res.status(500).json({ error: "Search failed", details: err.message });
  }
});

export default router;