// iShot High-DPI Browser Frame Mockup Renderer — by iMonZ
function wrapWithBrowserFrame(sourceCanvas, pageUrl = "") {
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;

  const scale = Math.max(1, Math.min(2, srcW / 1000));
  const pad = Math.round(44 * scale);
  const titleBarH = Math.round(42 * scale);
  const radius = Math.round(14 * scale);

  const winW = srcW;
  const winH = srcH + titleBarH;
  const outW = winW + pad * 2;
  const outH = winH + pad * 2;

  const out = document.createElement("canvas");
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Modern soft pastel gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, outW, outH);
  bgGrad.addColorStop(0, "#E0E7FF");
  bgGrad.addColorStop(0.5, "#DBEAFE");
  bgGrad.addColorStop(1, "#CFFAFE");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, outW, outH);

  // Subtle ambient glow
  const glow = ctx.createRadialGradient(outW * 0.25, outH * 0.2, 10, outW * 0.25, outH * 0.2, outW * 0.7);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.65)");
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, outW, outH);

  // Soft realistic window shadow
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.22)";
  ctx.shadowBlur = Math.round(32 * scale);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(14 * scale);
  ctx.fillStyle = "#FFFFFF";
  drawRoundedRectPath(ctx, pad, pad, winW, winH, radius);
  ctx.fill();
  ctx.restore();

  // Clip rounded window
  ctx.save();
  drawRoundedRectPath(ctx, pad, pad, winW, winH, radius);
  ctx.clip();

  // Title bar surface
  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(pad, pad, winW, titleBarH);

  // Bottom border of title bar
  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(pad, pad + titleBarH - Math.max(1, Math.round(scale)), winW, Math.max(1, Math.round(scale)));

  // macOS-style traffic light dots
  const dotR = Math.round(5.5 * scale);
  const dotY = pad + Math.round(titleBarH / 2);
  const dotStartX = pad + Math.round(18 * scale);
  const dotGap = Math.round(18 * scale);
  const dotColors = ["#FF5F57", "#FEBC2E", "#28C840"];
  dotColors.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(dotStartX + i * dotGap, dotY, dotR, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  // Clean domain pill in center of title bar
  let cleanDomain = "imonz.ir";
  if (pageUrl) {
    try {
      const u = new URL(pageUrl);
      if (u.hostname) cleanDomain = u.hostname.replace(/^www\./, "");
    } catch (e) {
      cleanDomain = pageUrl.slice(0, 40);
    }
  }

  const pillW = Math.min(Math.round(winW * 0.48), Math.max(Math.round(180 * scale), Math.round(cleanDomain.length * 9 * scale + 36 * scale)));
  const pillH = Math.round(24 * scale);
  const pillX = pad + Math.round((winW - pillW) / 2);
  const pillY = pad + Math.round((titleBarH - pillH) / 2);

  ctx.fillStyle = "#FFFFFF";
  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, Math.round(7 * scale));
  ctx.fill();
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = Math.max(1, Math.round(scale));
  ctx.stroke();

  ctx.fillStyle = "#475569";
  ctx.font = `600 ${Math.round(11.5 * scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(cleanDomain, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

  // Draw captured screenshot body at full native resolution
  ctx.drawImage(sourceCanvas, pad, pad + titleBarH, srcW, srcH);

  ctx.restore();

  // Outer crisp window hairline
  ctx.save();
  drawRoundedRectPath(ctx, pad, pad, winW, winH, radius);
  ctx.strokeStyle = "rgba(15, 23, 42, 0.12)";
  ctx.lineWidth = Math.max(1, Math.round(scale));
  ctx.stroke();
  ctx.restore();

  return out;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
