// iShot Zero-Dependency Client-Side Binary PDF 1.4 Builder
// Author: imonz | https://imonz.ir

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(",")[1];
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function canvasToJpegData(canvas, quality = 0.92) {
  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  return {
    bytes: dataUrlToUint8Array(dataUrl),
    width: canvas.width,
    height: canvas.height
  };
}

/**
 * Generates a valid PDF Blob from an array of HTMLCanvasElement objects.
 * mode: 'fit' (exact page dimensions per image) or 'a4' (multi-page A4 595x842 pt)
 */
function buildPdfBlobFromCanvases(canvases, mode = "fit") {
  const chunks = [];
  let offset = 0;
  const offsets = [0]; // object 0 is free

  function pushStr(str) {
    const enc = new TextEncoder().encode(str);
    chunks.push(enc);
    offset += enc.length;
  }

  function pushBytes(uint8) {
    chunks.push(uint8);
    offset += uint8.length;
  }

  function startObj(num) {
    offsets[num] = offset;
    pushStr(`${num} 0 obj\n`);
  }

  function endObj() {
    pushStr("\nendobj\n");
  }

  // Expand canvases into page slices if mode === 'a4'
  const pagesData = [];
  if (mode === "a4") {
    const A4_W = 595.28;
    const A4_H = 841.89;
    const margin = 24;
    const usableW = A4_W - margin * 2;
    const usableH = A4_H - margin * 2;

    for (const c of canvases) {
      const scale = usableW / c.width;
      const slicePxH = Math.floor(usableH / scale);
      let y = 0;
      while (y < c.height) {
        const h = Math.min(slicePxH, c.height - y);
        const sliceCanvas = document.createElement("canvas");
        sliceCanvas.width = c.width;
        sliceCanvas.height = h;
        const sctx = sliceCanvas.getContext("2d");
        sctx.fillStyle = "#ffffff";
        sctx.fillRect(0, 0, c.width, h);
        sctx.drawImage(c, 0, y, c.width, h, 0, 0, c.width, h);

        const drawW = usableW;
        const drawH = h * scale;
        pagesData.push({
          pageW: A4_W,
          pageH: A4_H,
          drawX: margin,
          drawY: A4_H - margin - drawH,
          drawW,
          drawH,
          img: canvasToJpegData(sliceCanvas, 0.92)
        });
        y += h;
      }
    }
  } else {
    for (const c of canvases) {
      // Convert pixels to points (72/96 = 0.75), capped nicely
      const ptW = Math.max(100, c.width * 0.75);
      const ptH = Math.max(100, c.height * 0.75);
      pagesData.push({
        pageW: ptW,
        pageH: ptH,
        drawX: 0,
        drawY: 0,
        drawW: ptW,
        drawH: ptH,
        img: canvasToJpegData(c, 0.92)
      });
    }
  }

  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  // Obj 1: Catalog
  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>");
  endObj();

  // Obj 2: Pages (placeholder kids list written now)
  const pageObjNums = [];
  let nextObj = 3;
  for (let i = 0; i < pagesData.length; i++) {
    pageObjNums.push(nextObj);
    nextObj += 3; // Page, Content, Image XObject
  }

  startObj(2);
  pushStr(`<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pagesData.length} >>`);
  endObj();

  pagesData.forEach((p, idx) => {
    const pageObj = pageObjNums[idx];
    const contentObj = pageObj + 1;
    const imgObj = pageObj + 2;
    const imgName = `/Im${idx + 1}`;

    // Page Object
    startObj(pageObj);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.pageW.toFixed(2)} ${p.pageH.toFixed(2)}] ` +
      `/Resources << /XObject << ${imgName} ${imgObj} 0 R >> >> /Contents ${contentObj} 0 R >>`
    );
    endObj();

    // Content Stream
    const stream = `q ${p.drawW.toFixed(2)} 0 0 ${p.drawH.toFixed(2)} ${p.drawX.toFixed(2)} ${p.drawY.toFixed(2)} cm ${imgName} Do Q`;
    startObj(contentObj);
    pushStr(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    endObj();

    // Image XObject
    startObj(imgObj);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${p.img.width} /Height ${p.img.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.img.bytes.length} >>\nstream\n`
    );
    pushBytes(p.img.bytes);
    pushStr("\nendstream");
    endObj();
  });

  const xrefStart = offset;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i++) {
    const offStr = String(offsets[i]).padStart(10, "0");
    pushStr(`${offStr} 00000 n \n`);
  }

  pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

  return new Blob(chunks, { type: "application/pdf" });
}
