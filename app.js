const express = require("express");
const app = express();

// ===== Data (Chef, Tools, Leaderboard) =====
const chefs = [
  { id: 1, name: "Awa", skill: 90, specialty: "Speed" },
  { id: 2, name: "Kimmy", skill: 80, specialty: "Accuracy" },
  { id: 3, name: "Morrol", skill: 75, specialty: "Cleanliness" },
  { id: 4, name: "Moza", skill: 70, specialty: "Burn Control" },
];

const tools = [
  { id: 1, name: "Non-stick Pan", bonusType: "burn", bonus: 0.08 },
  { id: 2, name: "Measuring Cup", bonusType: "accuracy", bonus: 0.10 },
  { id: 3, name: "Kitchen Timer", bonusType: "time", bonus: 0.07 },
  { id: 4, name: "Cleaning Spray", bonusType: "clean", bonus: 0.10 },
];

const leaderboard = [];

// ===== Express Setup =====
app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// ===== Routes =====
app.use(express.static("public"));
app.get("/", (req, res) => {
  res.redirect("/chefs");
});

app.use(express.static("public"));
app.get("/chefs", (req, res) => {
  res.render("chefs", { chefs });
});

app.use(express.static("public"));
app.get("/cook", (req, res) => {
  const chefId = Number(req.query.chefId);
  const chef = chefs.find((c) => c.id === chefId);
  if (!chef) return res.redirect("/chefs");

  res.render("cook", { chef, tools });
});

app.post("/cook", (req, res) => {
  const chefId = Number(req.body.chefId);
  const toolId = Number(req.body.toolId);

  const chef = chefs.find((c) => c.id === chefId);
  const tool = tools.find((t) => t.id === toolId);

  if (!chef || !tool) return res.redirect("/chefs");

  const timeDiff = Number(req.body.timeDiff); // 0-120
  const burnLevel = Number(req.body.burnLevel); // 0-10
  const cleanliness = Number(req.body.cleanliness); // 0-100
  const ingredientAccuracy = Number(req.body.ingredientAccuracy); // 0-100

  // NORMALISASI (pakai LET karena nanti di-boost tool)
  let timeNorm = Math.max(0, Math.min(1, 1 - timeDiff / 120));
  let burnNorm = Math.max(0, Math.min(1, 1 - burnLevel / 10));
  let cleanNorm = Math.max(0, Math.min(1, cleanliness / 100));
  let accNorm = Math.max(0, Math.min(1, ingredientAccuracy / 100));

  // BONUS TOOL
  if (tool.bonusType === "time") timeNorm = Math.min(1, timeNorm + tool.bonus);
  if (tool.bonusType === "burn") burnNorm = Math.min(1, burnNorm + tool.bonus);
  if (tool.bonusType === "clean") cleanNorm = Math.min(1, cleanNorm + tool.bonus);
  if (tool.bonusType === "accuracy") accNorm = Math.min(1, accNorm + tool.bonus);

  // WEIGHTED SCORE
  const w = { time: 0.25, burn: 0.30, clean: 0.20, acc: 0.25 };
  const baseScore = Math.round(
    (w.time * timeNorm +
      w.burn * burnNorm +
      w.clean * cleanNorm +
      w.acc * accNorm) * 100
  );

  // BONUS CHEF (0-5 poin)
  const chefBonusPoints = Math.round((chef.skill / 100) * 5);

  const score = Math.min(100, baseScore + chefBonusPoints);

  // GRADE
  let grade = "C";
  if (score >= 90) grade = "S";
  else if (score >= 80) grade = "A";
  else if (score >= 70) grade = "B";

  // SARAN PERBAIKAN (ambil norm terendah)
  const parts = [
    { key: "Time", value: timeNorm },
    { key: "Burn", value: burnNorm },
    { key: "Cleanliness", value: cleanNorm },
    { key: "Accuracy", value: accNorm },
  ];
  parts.sort((a, b) => a.value - b.value);
  const weakest = parts[0].key;

  let tip = "";
  if (weakest === "Time") tip = "Coba latih timing biar lebih tepat ⏱️";
  if (weakest === "Burn") tip = "Kurangi api / perhatikan tingkat gosong 🔥";
  if (weakest === "Cleanliness") tip = "Jaga kebersihan meja & alat masak 🧼";
  if (weakest === "Accuracy") tip = "Perhatikan takaran & bahan yang benar 🥗";

  // SIMPAN KE LEADERBOARD
  leaderboard.push({
    chefName: chef.name,
    toolName: tool.name,
    score,
    grade,
    createdAt: new Date(),
  });

  // RENDER RESULT
  res.render("result", {
    chefName: chef.name,
    toolName: tool.name,
    score,
    grade,
    timeDiff,
    burnLevel,
    cleanliness,
    ingredientAccuracy,
    weakest,
    tip,
  });
});

app.get("/leaderboard", (req, res) => {
  const sorted = [...leaderboard].sort((a, b) => b.score - a.score);
  res.render("leaderboard", { leaderboard: sorted });
});

app.listen(3000, () => {
  console.log("Server jalan di http://localhost:3000");
});
