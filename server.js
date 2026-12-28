const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse/sync");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY;
const DATA_DIR = path.join(__dirname, "data");
const INBOX = path.join(DATA_DIR, "inbox");
const PROCESSED = path.join(DATA_DIR, "processed");
const DB_FILE = path.join(DATA_DIR, "db.json");

for (const dir of [DATA_DIR, INBOX, PROCESSED]) fs.mkdirSync(dir, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({ players: [], history: [] }, null, 2));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));
const upload = multer({
  dest: INBOX,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /\.csv$/i.test(file.originalname))
});

function readDB() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
  catch { return { players: [], history: [] }; }
}
function writeDB(db) { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function adminOnly(req, res, next) {
  if (!ADMIN_KEY) return res.status(503).json({ error: "Server admin key is not configured. Set ADMIN_KEY in hosting environment." });
  const supplied = req.get("x-admin-key") || req.body.adminKey;
  if (supplied !== ADMIN_KEY) return res.status(401).json({ error: "Admin Key ভুল বা দেওয়া হয়নি।" });
  next();
}

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "OP GUILD Glory Tracker" }));
app.get("/api/data", (_req, res) => {
  const db = readDB();
  const players = db.players.slice().sort((a, b) => b.glory - a.glory);
  res.json({ players, history: db.history.slice(-100).reverse(), updatedAt: db.updatedAt || null });
});

app.post("/api/upload", adminOnly, upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "একটি CSV ফাইল নির্বাচন করো।" });
  const savedPath = req.file.path;
  try {
    const content = fs.readFileSync(savedPath, "utf8").replace(/^\uFEFF/, "");
    const rows = parse(content, { columns: true, skip_empty_lines: true, trim: true, bom: true });
    const required = ["name", "uid", "glory", "group"];
    const headers = rows.length ? Object.keys(rows[0]).map(h => h.toLowerCase()) : [];
    const missing = required.filter(h => !headers.includes(h));
    if (missing.length) throw new Error("CSV header প্রয়োজন: name,uid,glory,group");

    const db = readDB();
    let changed = 0;
    for (const raw of rows) {
      const row = {};
      for (const [k, v] of Object.entries(raw)) row[k.toLowerCase()] = String(v).trim();
      const name = row.name, uid = row.uid;
      const glory = Number(row.glory);
      const group = row.group;
      if (!name || !uid || !Number.isFinite(glory) || glory < 0) continue;
      if (!["1", "2", "group 1", "group 2"].includes(group.toLowerCase())) continue;
      const normalizedGroup = group.toLowerCase().includes("2") ? "Group 2" : "Group 1";
      const existing = db.players.find(p => p.uid === uid);
      const previousGlory = existing ? existing.glory : null;
      const player = { name, uid, glory, group: normalizedGroup, updatedAt: new Date().toISOString() };
      if (existing) Object.assign(existing, player);
      else db.players.push(player);
      db.history.push({ name, uid, group: normalizedGroup, oldGlory: previousGlory, glory, change: previousGlory === null ? null : glory - previousGlory, at: player.updatedAt });
      changed++;
    }
    if (!changed) throw new Error("CSV-তে বৈধ Player row পাওয়া যায়নি।");
    db.updatedAt = new Date().toISOString();
    writeDB(db);
    const processedName = `${Date.now()}-${path.basename(req.file.originalname).replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    fs.renameSync(savedPath, path.join(PROCESSED, processedName));
    res.json({ ok: true, updated: changed, updatedAt: db.updatedAt });
  } catch (err) {
    if (fs.existsSync(savedPath)) fs.unlinkSync(savedPath);
    res.status(400).json({ error: err.message || "CSV পড়া যায়নি।" });
  }
});

app.listen(PORT, () => console.log(`OP GUILD Glory Tracker running on port ${PORT}`));
