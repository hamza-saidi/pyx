const fs = require('fs');
const { parse } = require('csv-parse/sync');
const { stringify } = require('csv-stringify/sync');

// Parse un fichier CSV en tableau d'objets
async function parseCsv(filePath) {
  const content = fs.readFileSync(filePath);
  return parse(content, {
    columns: true,
    skip_empty_lines: true
  });
}

// Génère un CSV à partir d'un tableau d'objets
function generateCsv(data) {
  return stringify(data, {
    header: true
  });
}

module.exports = { parseCsv, generateCsv }; 