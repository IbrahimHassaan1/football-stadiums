require('dotenv').config();
const fetch = require('node-fetch');
const { PrismaClient } = require('@prisma/client');
const { translateText } = require('../api/src/services/translator');
const { uploadImageToBlob } = require('./uploadImage');

const prisma = new PrismaClient();

async function fetchWikipediaStadiums() {
  // Fetch from Wikipedia API: list of football stadiums (limit 200 for demo)
  const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&list=search&srsearch=football%20stadium&srlimit=200';
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Wikipedia fetch failed: ${resp.status}`);
  const data = await resp.json();
  // Each result has title, snippet, pageid
  return data.query.search.map(item => ({
    id: Number(item.pageid),
    name: item.title,
    // We'll fetch description via extracts later if needed, but for now use snippet as description
    description: item.snippet.replace(/<[^>]*>/g, ''),
    // We'll try to get image via pageimages prop later
  }));
}

// Helper: get page details (extracts and images) for a list of pageids
async function fetchPageDetails(pageIds) {
  if (!pageIds.length) return {};
  const ids = pageIds.join('|');
  const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=extracts|pageimages&exintro&explaintext&piprop=original&pithumbsize=500&pageids=${ids}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Page details fetch failed: ${resp.status}`);
  const data = await resp.json();
  const pages = data.query.pages;
  const result = {};
  for (const pid in pages) {
    const p = pages[pid];
    result[pid] = {
      extract: p.extract || '',
      thumbnail: p.thumbnail ? p.thumbnail.source : undefined,
      original: p.original ? p.original.source : undefined,
    };
  }
  return result;
}

// Resolve latitude/longitude via OpenStreetMap Nominatim (simple)
async function getLatLonForStadium(name, city, country) {
  const query = encodeURIComponent(`${name} ${city || ''} ${country || ''} stadium`);
  const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`;
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'football-stadiums-ingest/1.0 (contact@example.com)' },
  });
  if (!resp.ok) return { lat: null, lon: null };
  const data = await resp.json();
  if (data.length === 0) return { lat: null, lon: null };
  const [place] = data;
  return { lat: parseFloat(place.lat), lon: parseFloat(place.lon) };
}

async function main() {
  try {
    console.log('Fetching stadium list from Wikipedia...');
    const stadiums = await fetchWikipediaStadiums();
    console.log(`Found ${stadiums.length} stadiums.`);

    // Fetch details (extracts and images) for all
    const pageIds = stadiums.map(s => s.id);
    console.log('Fetching page details (extracts/images)...');
    const details = await fetchPageDetails(pageIds);

    // Process each stadium
    for (const s of stadiums) {
      const det = details[s.id] || {};
      s.description = det.extract || s.description;
      const imageUrl = det.original || det.thumbnail;
      // Get lat/lon
      const { lat, lon } = await getLatLonForStadium(s.name, s.city, s.country);
      s.lat = lat;
      s.lng = lon;

      // Upload image to Azure Blob if we have an image URL
      if (imageUrl) {
        try {
          const blobUrl = await uploadImageToBlob(imageUrl, `${s.id}.jpg`);
          s.imageUrl = blobUrl;
          console.log(`Uploaded image for ${s.name}`);
        } catch (imgErr) {
          console.warn(`Failed to upload image for ${s.name}:`, imgErr.message);
          s.imageUrl = null;
        }
      } else {
        s.imageUrl = null;
      }

      // Translate description to supported languages (es, fr, zh)
      const langs = { es: 'es-ES', fr: 'fr-FR', zh: 'zh-Hans' };
      const translationPromises = Object.entries(langs).map(async ([key, locale]) => {
        try {
          const translated = await translateText(s.description, locale);
          return [key, translated];
        } catch (e) {
          console.warn(`Translation failed for ${s.name} to ${locale}:`, e.message);
          return [key, s.description]; // fallback to original
        }
      });
      const translations = await Promise.all(translationPromises);
      for (const [key, translated] of translations) {
        s[`description_${key}`] = translated;
      }

      // Upsert into database
      await prisma.stadium.upsert({
        where: { id: s.id },
        update: s,
        create: s,
      });

      console.log(`Processed ${s.name} (ID ${s.id})`);
    }

    console.log('✅ Ingestion completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Ingestion failed:', err);
    process.exit(1);
  }
}

main();