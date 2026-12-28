import fs from "fs";
import path from "path";
import mammoth from "mammoth";
import { pdfText } from "./pdftext.js";

// File types the app can read as documents
export const DOC_EXT = [".pdf", ".docx", ".txt", ".md", ".csv"];

export async function extractText(file) {
  const ext = path.extname(file).toLowerCase();
  const buf = fs.readFileSync(file);
  if (ext === ".pdf") return pdfText(buf);
  if (ext === ".docx")
    return (await mammoth.extractRawText({ buffer: buf })).value;
  return buf.toString("utf8"); // .txt, .md, .csv
}
