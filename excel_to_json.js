const XLSX = require("xlsx");
const fs = require("fs");

/**
 * Convert Excel date serial number to YYYY-MM-DD
 * Excel epoch starts from 1899-12-30
 */
function excelDateToISO(serial) {
  const excelEpoch = new Date(1899, 11, 30);
  const date = new Date(excelEpoch.getTime() + serial * 86400000);
  return date.toISOString().split("T")[0];
}

// Load workbook
const workbook = XLSX.readFile("bike_master.xlsx");

// Read sheets
const metaSheet = XLSX.utils.sheet_to_json(workbook.Sheets["Meta"]);
const brandsSheet = XLSX.utils.sheet_to_json(workbook.Sheets["Brands"]);
const modelsSheet = XLSX.utils.sheet_to_json(workbook.Sheets["Models"]);

// ---------------- META ----------------
const meta = {};
metaSheet.forEach(row => {
  if (row.key === "last_updated" && typeof row.value === "number") {
    meta[row.key] = excelDateToISO(row.value);
  } else {
    meta[row.key] = String(row.value);
  }
});

// ---------------- BRANDS + MODELS ----------------
const brands = brandsSheet.map(brand => {
  const models = modelsSheet
    .filter(m => m.brand_id === brand.brand_id)
    .map(m => {
      Object.keys(m).forEach(k => {
        if (m[k] === undefined || m[k] === null) {
          m[k] = "";
        }
      });
      return m;
    });

  return {
    id: brand.brand_id,
    name: brand.name,
    type: brand.type,
    country: brand.country,
    logo_url: brand.logo_url || "",
    models
  };
});

// ---------------- FINAL JSON ----------------
const finalJson = {
  schema: meta.schema,
  version: meta.version,
  min_app_version: meta.min_app_version,
  last_updated: meta.last_updated,
  brands
};

// Write JSON file
fs.writeFileSync(
  "bike_master.json",
  JSON.stringify(finalJson, null, 2),
  "utf-8"
);

console.log("✅ bike_master.json generated successfully");
