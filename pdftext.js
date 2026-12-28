import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

// Returns the plain text of a PDF buffer, page by page.
export async function pdfText(buffer) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    pages.push(content.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join(''));
  }
  return pages.join('\n\n');
}
