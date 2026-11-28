var WIDTH = 960;
var HEIGHT = 540;

function fit(ctx, text, maxWidth) {
  var value = String(text || "");
  if (ctx.measureText(value).width <= maxWidth) return value;
  while (value.length > 1 && ctx.measureText(value + "...").width > maxWidth) {
    value = value.slice(0, -1);
  }
  return value + "...";
}

function drawLabel(ctx, text, x, y) {
  ctx.fillStyle = "#64748b";
  ctx.font = "700 11px sans-serif";
  ctx.fillText(text, x, y);
}

function drawValue(ctx, text, x, y, maxWidth) {
  ctx.fillStyle = "#f1f5f9";
  ctx.font = "600 16px sans-serif";
  ctx.fillText(fit(ctx, text, maxWidth), x, y);
}

// p: { eyebrow, expoTitle, tag, status, holderLabel, holder, sub, fields: [{label, value}], passId }
export function renderPassPng(p) {
  var canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  var ctx = canvas.getContext("2d");
  if (!ctx) return "";

  var cardX = 48;
  var cardY = 126;
  var cardW = WIDTH - 96;
  var cardH = HEIGHT - 166;

  ctx.fillStyle = "#060911";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "700 13px sans-serif";
  ctx.fillText(p.eyebrow, 48, 56);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 30px sans-serif";
  ctx.fillText(fit(ctx, p.expoTitle, WIDTH - 96), 48, 98);

  var grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  grad.addColorStop(0, "#101827");
  grad.addColorStop(1, "#090e18");
  ctx.fillStyle = grad;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "700 13px sans-serif";
  ctx.fillText(p.tag, cardX + 28, cardY + 42);

  // Status pill
  var pillW = 148;
  var pillX = cardX + cardW - pillW - 28;
  ctx.fillStyle = "rgba(16, 185, 129, 0.18)";
  ctx.fillRect(pillX, cardY + 22, pillW, 30);
  ctx.strokeStyle = "rgba(52, 211, 153, 0.45)";
  ctx.strokeRect(pillX, cardY + 22, pillW, 30);
  ctx.fillStyle = "#6ee7b7";
  ctx.font = "700 11px sans-serif";
  var statusW = ctx.measureText(p.status).width;
  ctx.fillText(p.status, pillX + (pillW - statusW) / 2, cardY + 41);

  // Holder
  drawLabel(ctx, p.holderLabel, cardX + 28, cardY + 86);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 26px sans-serif";
  ctx.fillText(fit(ctx, p.holder, cardW - 56), cardX + 28, cardY + 118);
  if (p.sub) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "400 15px sans-serif";
    ctx.fillText(fit(ctx, p.sub, cardW - 56), cardX + 28, cardY + 144);
  }

  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.beginPath();
  ctx.moveTo(cardX + 28, cardY + 168);
  ctx.lineTo(cardX + cardW - 28, cardY + 168);
  ctx.stroke();

  // 4 detail fields: 2 columns, 2 rows
  var cols = [cardX + 28, cardX + cardW / 2 + 12];
  for (var i = 0; i < p.fields.length && i < 4; i++) {
    var col = i % 2;
    var row = Math.floor(i / 2);
    var labelY = cardY + 200 + row * 66;
    drawLabel(ctx, p.fields[i].label, cols[col], labelY);
    drawValue(ctx, p.fields[i].value, cols[col], labelY + 26, cardW / 2 - 40);
  }

  // Footer
  ctx.fillStyle = "#64748b";
  ctx.font = "12px monospace";
  ctx.fillText("PASS ID: " + p.passId, cardX + 28, cardY + cardH - 16);

  return canvas.toDataURL("image/png");
}

export function downloadPassPng(p) {
  var url = renderPassPng(p);
  if (!url) return;
  var a = document.createElement("a");
  a.href = url;
  a.download = String(p.passId || "pass").toLowerCase() + ".png";
  document.body.appendChild(a);
  a.click();
  a.remove();
}