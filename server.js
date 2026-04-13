import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = Number(process.env.PORT || 8080);
const dataDir = path.join(__dirname, "data");
const publicDir = path.join(__dirname, "public");
const runExecFile = promisify(execFile);
const fs20FolderPath = "\\\\fs20.itnet.is\\Taeknigolf\\Besta Deild 2026";

const landingContent = {
  title: "Besta 2026",
  intro: "Leiðbeiningar og verkstýring fyrir Bestu deild 2026.",
  sections: [
    {
      title: "Highlights",
      items: [
        "12-15 mínútur: mörk, færi, spjöld, mikilvæg atvik og umdeild atvik.",
        "2-4 mínútur: mörk, spjöld og allra stærstu atvikin."
      ]
    },
    {
      title: "Highlights – Beinagrind",
      items: [
        "Inngangur",
        "Upphitunarmyndir",
        "Leikmenn að labba inn",
        "Match ID",
        "Bestu deildar lagið",
        "Innkynning hjá lýsanda",
        "Endar með Bestu deildar wæpu",
        "Highlights fyrri hálfleiks",
        "Hálfleiksskilti",
        "Highlights seinni hálfleiks",
        "Endaskilti"
      ]
    },
    {
      title: "Viðtöl",
      items: [
        "Viðtöl í heild sinni, sett á tímalínu.",
        "Einfalt transition á milli viðtala ef þarf.",
        "Allir viðmælendur súbbaðir í upphafi viðtals."
      ]
    },
    {
      title: "Mikilvægt að muna",
      items: [
        "Setja fælana í rétta möppu: \\fs20.itnet.is\\Taeknigolf\\Besta Deild 2026 (karla eða kvenna).",
        "Setja fælana með réttum skráarheitum samkvæmt Excel skjali (T númer) í sömu möppu.",
        "Exporta í útsendingargæðum sem .mxf."
      ]
    }
  ]
};

app.use(express.json({ limit: "1mb" }));
app.use(express.static(publicDir));

function categoryFile(category) {
  if (!["karlar", "konur"].includes(category)) {
    throw new Error("Invalid category");
  }
  return path.join(dataDir, `${category}.json`);
}

async function readSchedule(category) {
  const filePath = categoryFile(category);
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw);
}

async function writeSchedule(category, data) {
  const filePath = categoryFile(category);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

function normalizeRow(row, nextId) {
  return {
    id: String(row.id || nextId),
    date: String(row.date || "").trim(),
    match: String(row.match || "").trim(),
    slots: {
      a: row.slots?.a || { code: "", status: "" },
      b: row.slots?.b || { code: "", status: "" },
      c: row.slots?.c || { code: "", status: "" },
      d: row.slots?.d || { code: "", status: "" }
    }
  };
}

app.get("/api/landing", (_req, res) => {
  res.json(landingContent);
});

app.get("/api/schedules/:category", async (req, res) => {
  try {
    const data = await readSchedule(req.params.category);
    res.json(data);
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message });
  }
});

app.put("/api/schedules/:category", async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || !Array.isArray(payload.rows)) {
      return res.status(400).json({ ok: false, error: "rows array is required" });
    }
    const normalized = {
      title: String(payload.title || req.params.category),
      headers: Array.isArray(payload.headers) ? payload.headers : ["Dags.", "Leikur", "a - Lengra Highlight", "b - Mörkin", "c - Viðtöl við þjálfara og leikmenn", "d - Umræða úr stúkunni"],
      rows: payload.rows.map((row, index) => normalizeRow(row, index + 1))
    };
    await writeSchedule(req.params.category, normalized);
    res.json({ ok: true, rows: normalized.rows.length });
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message });
  }
});

app.post("/api/schedules/:category/rows", async (req, res) => {
  try {
    const schedule = await readSchedule(req.params.category);
    const nextId = schedule.rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
    const row = normalizeRow(req.body || {}, nextId);
    schedule.rows.push(row);
    await writeSchedule(req.params.category, schedule);
    res.json({ ok: true, row });
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message });
  }
});

app.post("/api/schedules/:category/sync-from-excel", async (req, res) => {
  try {
    const category = req.params.category;
    categoryFile(category); // validate
    const scriptPath = path.join(__dirname, "tools", "sync_schedule_from_excel.py");
    const { stdout } = await runExecFile("python", [scriptPath, category], {
      windowsHide: true,
    });

    const parsed = JSON.parse(String(stdout || "{}").trim() || "{}");
    res.json(parsed);
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message || "Sync failed" });
  }
});

app.post("/api/open-fs20", async (_req, res) => {
  try {
    await runExecFile("powershell", [
      "-NoProfile",
      "-Command",
      `Start-Process explorer.exe '${fs20FolderPath}'`,
    ], {
      windowsHide: true,
    });
    res.json({ ok: true, path: fs20FolderPath });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || "Failed to open folder" });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(port, () => {
  console.log(`Besta 2026 running on http://127.0.0.1:${port}`);
});
