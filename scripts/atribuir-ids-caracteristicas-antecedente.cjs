const fs = require("node:fs");
const path = require("node:path");

const arquivo = path.resolve(__dirname, "../assets/data/antecedentes-2024.json");
const dados = JSON.parse(fs.readFileSync(arquivo, "utf8"));
const tipos = [
  "ability-score-increase",
  "origin-feat",
  "skill-proficiencies",
  "tool-proficiency",
  "starting-equipment",
];

for (const antecedente of dados.antecedentes || []) {
  antecedente.caracteristicasIds = Object.fromEntries(
    tipos.map((tipo) => [tipo, `${antecedente.id}-${tipo}`]),
  );
}

fs.writeFileSync(arquivo, `${JSON.stringify(dados, null, 2)}\n`, "utf8");
