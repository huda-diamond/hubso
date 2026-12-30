// Makes the fictional test contracts as typed Somali PDFs, from test-data/contracts.json.
// Run it with: npm run make-pdfs
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const root = process.cwd();
const list = JSON.parse(await readFile(path.join(root, "test-data", "contracts.json"), "utf8"));

// The lines of one contract, top to bottom. "h" = big title, "s" = section, "l" = label + value.
function contractLines(c) {
  const b = c.boundaries ?? {};
  const lines = [
    ["h", "HESHIISKA IIBKA DHULKA"],
    ["l", "Tixraac:", c.ref, "Taariikh:", c.date],
    ["s", "1. IIBIYAHA"],
    ["l", "Magaca:", c.seller?.name],
    ["l", "Aqoonsi:", c.seller?.id, "Tel:", c.seller?.phone],
    ["s", "2. IIBSADAHA"],
    ["l", "Magaca:", c.buyer?.name],
    ["l", "Aqoonsi:", c.buyer?.id, "Tel:", c.buyer?.phone],
    ["s", "3. DHULKA"],
    ["l", "Lambarka faylka (TR / File No):", c.fileNo],
    ["l", "Degmada:", c.district ? `${c.district}, Hargeysa` : ""],
    ["l", "Sida iibiyuhu u helay dhulka:", c.acquisition],
    ["l", "Cabbirka:", c.size, "Bedka:", c.area],
    ["l", "Xadka Waqooyi:", b.north],
    ["l", "Xadka Koonfur:", b.south],
    ["l", "Xadka Bari:", b.east],
    ["l", "Xadka Galbeed:", b.west],
    ["s", "4. QIIMAHA"],
    ["l", "Tiro ahaan:", c.priceFigure],
    ["l", "Qoraal ahaan:", c.priceWords],
    ["l", "Bixinta:", c.payment],
    ["l", "Rasiidka canshuurta dhulka:", c.taxReceipt],
    ["s", "5. MARKHAATIYAAL"],
    ...(c.witnesses ?? []).map((w, i) => ["l", `${i + 1}) Magaca:`, w.name, "Aqoonsi:", w.id]),
  ];
  // Extra text, for example the test contract with a hidden instruction.
  for (const note of c.notes ?? []) lines.push(["p", note]);
  lines.push(["s", "6. SAXIIXYADA"]);
  lines.push(["l", "Iibiyaha:", "____________", "Iibsadaha:", "____________"]);
  lines.push(["l", "Nootaayada:", "____________"]);
  return lines;
}

async function makePdf(c) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Heshiiska iibka dhulka ${c.ref}`);
  const page = pdf.addPage([595, 842]); // A4
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const black = rgb(0, 0, 0);

  // Office name and a line under it.
  page.drawText(c.office.toUpperCase(), { x: 50, y: 800, size: 12, font: bold, color: black });
  page.drawText("HARGEYSA, SOMALILAND", { x: 50, y: 785, size: 9, font: regular, color: black });
  page.drawLine({ start: { x: 50, y: 775 }, end: { x: 545, y: 775 }, thickness: 1, color: black });

  let y = 745;
  for (const [kind, ...parts] of contractLines(c)) {
    if (kind === "h") {
      page.drawText(parts[0], { x: 170, y, size: 16, font: bold, color: black });
      y -= 30;
    } else if (kind === "s") {
      y -= 6;
      page.drawText(parts[0], { x: 50, y, size: 11, font: bold, color: black });
      y -= 18;
    } else if (kind === "p") {
      page.drawText(parts[0], { x: 60, y, size: 9, font: regular, color: black, maxWidth: 480, lineHeight: 12 });
      y -= 26;
    } else {
      // One or two "label: value" pairs on the same line.
      for (let i = 0; i < parts.length; i += 2) {
        const x = i === 0 ? 60 : 320;
        const label = parts[i];
        page.drawText(label, { x, y, size: 10, font: regular, color: black });
        page.drawText(parts[i + 1] || "", { x: x + regular.widthOfTextAtSize(label, 10) + 6, y, size: 10, font: bold, color: black });
      }
      y -= 17;
    }
  }
  return pdf.save();
}

for (const item of list) {
  const bytes = await makePdf(item.contract);
  await writeFile(path.join(root, "test-data", "pdfs", item.file), bytes);
  console.log(`made test-data/pdfs/${item.file}`);
}
