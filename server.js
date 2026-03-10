// server.js

const express = require("express");
const XLSX = require("xlsx");
const cors = require("cors");
const fs = require("fs");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

/* =========================
   FILE CONFIGURATION
========================= */

const INVENTORY_FILE = "inventory.xlsx";
const INVENTORY_SHEET = "Inventory";

const REQUEST_FILE = "requests.xlsx";
const REQUEST_SHEET = "Requests";

const INVENTORY_HEADERS = [
  "name",
  "type",
  "quantity",
  "location",
  "image"
];

const REQUEST_HEADERS = [
  "itemName",
  "student",
  "section",
  "lrn",
  "quantity",
  "days",
  "status"
];


/* =========================
   READ EXCEL
========================= */

function readExcel(file, sheet) {

  if (!fs.existsSync(file)) return [];

  const wb = XLSX.readFile(file);
  const ws = wb.Sheets[sheet];

  if (!ws) return [];

  return XLSX.utils.sheet_to_json(ws, { defval: "" });

}


/* =========================
   AUTO COLUMN WIDTH
========================= */

function autoWidth(data, headers) {

  return headers.map(header => {

    let max = header.length;

    data.forEach(row => {

      const value = row[header] ? row[header].toString() : "";

      if (value.length > max) {
        max = value.length;
      }

    });

    return { wch: max + 4 };

  });

}


/* =========================
   WRITE EXCEL (PRO VERSION)
========================= */

function writeExcel(file, sheet, data, headers) {

  const clean = data.map(row => {

    const out = {};

    headers.forEach(h => {

      if (h === "quantity" || h === "days")
        out[h] = row[h] ?? 0;
      else
        out[h] = row[h] ?? "";

    });

    return out;

  });

  const wb = fs.existsSync(file)
    ? XLSX.readFile(file)
    : XLSX.utils.book_new();

  const ws = XLSX.utils.json_to_sheet(clean, { header: headers });

  /* ---------- Column Width ---------- */

  ws["!cols"] = autoWidth(clean, headers);

  /* ---------- Freeze Header ---------- */

  ws["!freeze"] = { xSplit: 0, ySplit: 1 };

  /* ---------- Auto Filter ---------- */

  ws["!autofilter"] = {
    ref: `A1:${String.fromCharCode(64 + headers.length)}1`
  };

  /* ---------- Header Style ---------- */

  headers.forEach((header, i) => {

    const cell = ws[XLSX.utils.encode_cell({ r: 0, c: i })];

    if (cell) {
      cell.s = {
        font: { bold: true },
        alignment: { horizontal: "center" }
      };
    }

  });

  /* ---------- Center Important Columns ---------- */

  const centerCols = ["quantity", "days", "status"];

  headers.forEach((header, colIndex) => {

    if (centerCols.includes(header)) {

      for (let rowIndex = 1; rowIndex <= clean.length; rowIndex++) {

        const addr = XLSX.utils.encode_cell({
          r: rowIndex,
          c: colIndex
        });

        if (ws[addr]) {

          ws[addr].s = {
            alignment: { horizontal: "center" }
          };

        }

      }

    }

  });

  /* ---------- Save Sheet ---------- */

  wb.Sheets[sheet] = ws;

  if (!wb.SheetNames.includes(sheet)) {
    wb.SheetNames.push(sheet);
  }

  XLSX.writeFile(wb, file);

}


/* =========================
   INVENTORY ROUTES
========================= */

app.get("/inventory", (req, res) => {

  try {

    const inventory = readExcel(
      INVENTORY_FILE,
      INVENTORY_SHEET
    );

    res.json(inventory);

  } catch (err) {

    console.error(err);
    res.status(500).json({ error: "Failed to read inventory" });

  }

});


app.put("/inventory/update", (req, res) => {

  try {

    const items = req.body;

    if (!Array.isArray(items)) {
      return res
        .status(400)
        .json({ error: "Invalid inventory data" });
    }

    writeExcel(
      INVENTORY_FILE,
      INVENTORY_SHEET,
      items,
      INVENTORY_HEADERS
    );

    res.json({
      message: "Inventory updated",
      total: items.length
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Failed to update inventory",
      details: err.message
    });

  }

});


/* =========================
   REQUEST ROUTES
========================= */

app.get("/requests", (req, res) => {

  try {

    const requests = readExcel(
      REQUEST_FILE,
      REQUEST_SHEET
    );

    res.json(requests);

  } catch (err) {

    console.error(err);
    res.status(500).json({ error: "Failed to read requests" });

  }

});


app.put("/requests/update", (req, res) => {

  try {

    const requests = req.body;

    if (!Array.isArray(requests)) {

      return res
        .status(400)
        .json({ error: "Invalid request data" });

    }

    writeExcel(
      REQUEST_FILE,
      REQUEST_SHEET,
      requests,
      REQUEST_HEADERS
    );

    res.json({
      message: "Requests updated",
      total: requests.length
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Failed to update requests",
      details: err.message
    });

  }

});


/* =========================
   SERVER
========================= */

const PORT = 3000;

app.listen(PORT, () => {

  console.log(`Server running at http://localhost:${PORT}`);

});