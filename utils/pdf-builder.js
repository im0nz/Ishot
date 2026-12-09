// iShot Zero-Dependency High-Quality PDF 1.4 Generator — by iMonZ
async function buildPdfBlobFromImages(pages, mode = "fit") {
  const processedPages = [];
  for (const p of pages) {
    const img = await loadHtmlImage(p.dataUrl);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    // 0.98 near-lossless quality for sharp text and crisp UI details
    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.98);
    const jpegBytes = dataUrlToUint8Array(jpegDataUrl);

    let pageW, pageH, drawX, drawY, drawW, drawH;
    if (mode === "a4") {
      pageW = 595.28;
      pageH = 841.89;
      const margin = 24;
      const availW = pageW - margin * 2;
      const availH = pageH - margin * 2;
      const scale = Math.min(availW / canvas.width, availH / canvas.height);
      drawW = canvas.width * scale;
      drawH = canvas.height * scale;
      drawX = (pageW - drawW) / 2;
      drawY = pageH - margin - drawH;
    } else {
      pageW = canvas.width * 0.75;
      pageH = canvas.height * 0.75;
      drawX = 0;
      drawY = 0;
      drawW = pageW;
      drawH = pageH;
    }

    processedPages.push({
      width: canvas.width,
      height: canvas.height,
      jpegBytes,
      pageW,
      pageH,
      drawX,
      drawY,
      drawW,
      drawH
    });
  }

  const encoder = new TextEncoder();
  const chunks = [];
  let offset = 0;
  const xref = [0];

  function pushStr(str) {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    offset += bytes.length;
  }

  function pushBytes(bytes) {
    chunks.push(bytes);
    offset += bytes.length;
  }

  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  const pageCount = processedPages.length;
  const pageObjIds = [];

  // Object 1: Catalog
  xref[1] = offset;
  pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // Reserve Object 2 for Pages tree
  let nextObjId = 3;
  const pageBlocks = [];

  for (let i = 0; i < pageCount; i++) {
    const p = processedPages[i];
    const pageId = nextObjId++;
    const imgId = nextObjId++;
    const contentId = nextObjId++;
    pageObjIds.push(pageId);
    pageBlocks.push({ p, pageId, imgId, contentId });
  }

  // Object 2: Pages
  xref[2] = offset;
  const kidsStr = pageObjIds.map((id) => `${id} 0 R`).join(" ");
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${kidsStr} ] /Count ${pageCount} >>\nendobj\n`);

  for (const blk of pageBlocks) {
    const { p, pageId, imgId, contentId } = blk;

    // Page Object
    xref[pageId] = offset;
    pushStr(
      `${pageId} 0 obj\n` +
      `<< /Type /Page /Parent 2 0 R ` +
      `/MediaBox [0 0 ${p.pageW.toFixed(2)} ${p.pageH.toFixed(2)}] ` +
      `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> ` +
      `/Contents ${contentId} 0 R >>\n` +
      `endobj\n`
    );

    // Image XObject
    xref[imgId] = offset;
    pushStr(
      `${imgId} 0 obj\n` +
      `<< /Type /XObject /Subtype /Image ` +
      `/Width ${p.width} /Height ${p.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 ` +
      `/Filter /DCTDecode /Length ${p.jpegBytes.length} >>\n` +
      `stream\n`
    );
    pushBytes(p.jpegBytes);
    pushStr("\nendstream\nendobj\n");

    // Content Stream
    const streamCmd = `q\n${p.drawW.toFixed(2)} 0 0 ${p.drawH.toFixed(2)} ${p.drawX.toFixed(2)} ${p.drawY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
    const streamBytes = encoder.encode(streamCmd);
    xref[contentId] = offset;
    pushStr(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
    pushBytes(streamBytes);
    pushStr("endstream\nendobj\n");
  }

  const xrefOffset = offset;
  pushStr(`xref\n0 ${nextObjId}\n`);
  pushStr("0000000000 65535 f \n");
  for (let id = 1; id < nextObjId; id++) {
    const pos = String(xref[id] || 0).padStart(10, "0");
    pushStr(`${pos} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${nextObjId} /Root 1 0 R >>\n` +
    `startxref\n${xrefOffset}\n%%EOF`
  );

  return new Blob(chunks, { type: "application/pdf" });
}

function loadHtmlImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(",")[1];
  const bin = atob(base64);
  const len = bin.length;
  const arr = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    arr[i] = bin.charCodeAt(i);
  }
  return arr;
}
