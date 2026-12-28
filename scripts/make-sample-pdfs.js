import PDFDocument from 'pdfkit';
import fs from 'fs';
import { TOPICS } from './topics.js';
import { DETAILS } from './details.js';

if (TOPICS.length !== DETAILS.length) throw new Error(`Topics (${TOPICS.length}) and details (${DETAILS.length}) must match`);
fs.mkdirSync('data/pdfs', { recursive: true });
fs.rmSync('data/index.json', { force: true }); // old vectors are outdated once PDFs change

TOPICS.forEach(([title, overview], i) => {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
  const doc = new PDFDocument({ margin: 60 });
  doc.pipe(fs.createWriteStream(`data/pdfs/${String(i + 1).padStart(3, '0')}-${slug}.pdf`));
  doc.fontSize(22).text(title).moveDown(0.8);
  doc.fontSize(14).text('Overview').moveDown(0.3);
  doc.fontSize(12).text(overview, { lineGap: 4 }).moveDown();
  doc.fontSize(14).text('Details and examples').moveDown(0.3);
  doc.fontSize(12).text(DETAILS[i], { lineGap: 4 });
  doc.moveDown().fontSize(9).fillColor('gray').text('Software Engineering Notes - sample document');
  doc.end();
});
console.log(`Created ${TOPICS.length} sample PDFs in data/pdfs`);
