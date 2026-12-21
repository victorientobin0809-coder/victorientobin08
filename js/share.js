/* Rest'eco — Partage
 * - image au format story (1080 × 1920) dessinée dans un canvas
 * - partage via Web Share API, sinon téléchargement
 * - lien « Défier un ami » qui ouvre directement une recette (?recette=id)
 */
(function (root) {
  'use strict';

  var W = 1080, H = 1920;
  var C = { cream: '#FBF5EC', beige: '#F3E6D3', terra: '#C2603E', terraInk: '#A84E2F', sage: '#8A9A6B', choco: '#3E2C23', choco2: '#6B5A4E', gold: '#D9A03F', white: '#FFFFFF' };
  var EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  function loadFonts() {
    try {
      if (!document.fonts || !document.fonts.load) return Promise.resolve();
      return Promise.all([
        document.fonts.load('700 90px Fraunces'),
        document.fonts.load('800 40px Nunito'),
        document.fonts.load('700 40px Nunito')
      ]).catch(function () {});
    } catch (e) { return Promise.resolve(); }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Découpe un texte en lignes qui tiennent dans maxWidth. */
  function wrap(ctx, text, maxWidth) {
    var words = String(text).split(' '), lines = [], line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }

  /**
   * Dessine l'image de partage.
   * opts = { kicker, title, subtitle, emoji, c1, c2, stats: [{ e, value, label }] }
   */
  function drawStory(opts) {
    return loadFonts().then(function () {
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');

      // Fond crème
      ctx.fillStyle = C.cream;
      ctx.fillRect(0, 0, W, H);

      // Grand visuel en haut (couleur de l'univers)
      var g = ctx.createRadialGradient(330, 260, 40, 540, 520, 900);
      g.addColorStop(0, opts.c2 || '#E59A5C');
      g.addColorStop(1, opts.c1 || C.terra);
      ctx.fillStyle = g;
      roundRect(ctx, 0, -60, W, 1020, 90);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.arc(930, 120, 260, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(110, 860, 180, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Étiquette en haut
      ctx.font = '800 40px Nunito, sans-serif';
      var kicker = (opts.kicker || '').toUpperCase();
      var kw = ctx.measureText(kicker).width + 80;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      roundRect(ctx, (W - kw) / 2, 120, kw, 84, 42); ctx.fill();
      ctx.fillStyle = C.choco; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(kicker, W / 2, 163);

      // Emoji géant
      ctx.font = '380px ' + EMOJI_FONT;
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
      ctx.fillText(opts.emoji || '🍽', W / 2, 570);
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

      // Titre
      ctx.fillStyle = C.choco;
      ctx.font = '700 92px Fraunces, Georgia, serif';
      ctx.textBaseline = 'alphabetic';
      var lines = wrap(ctx, opts.title || '', 920).slice(0, 3);
      var y = 1110;
      lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += 104; });

      // Sous-titre
      if (opts.subtitle) {
        ctx.fillStyle = C.choco2;
        ctx.font = '700 44px Nunito, sans-serif';
        wrap(ctx, opts.subtitle, 900).slice(0, 2).forEach(function (l) { ctx.fillText(l, W / 2, y + 6); y += 58; });
      }

      // Cartes de statistiques
      var stats = (opts.stats || []).slice(0, 2);
      if (stats.length) {
        var cw = stats.length === 1 ? 600 : 440, gap = 40;
        var total = stats.length * cw + (stats.length - 1) * gap;
        var x0 = (W - total) / 2, cy = Math.max(y + 40, 1380);
        stats.forEach(function (s, i) {
          var x = x0 + i * (cw + gap);
          ctx.fillStyle = C.white;
          ctx.shadowColor = 'rgba(62,44,35,0.12)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
          roundRect(ctx, x, cy, cw, 230, 44); ctx.fill();
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
          ctx.font = '64px ' + EMOJI_FONT;
          ctx.fillText(s.e, x + cw / 2, cy + 80);
          ctx.fillStyle = C.terraInk;
          ctx.font = '700 58px Fraunces, Georgia, serif';
          ctx.fillText(s.value, x + cw / 2, cy + 160);
          ctx.fillStyle = C.choco2;
          ctx.font = '700 32px Nunito, sans-serif';
          ctx.fillText(s.label, x + cw / 2, cy + 205);
        });
      }

      // Logo et signature
      var ly = 1720;
      ctx.fillStyle = C.terra;
      roundRect(ctx, W / 2 - 230, ly - 52, 104, 104, 28); ctx.fill();
      ctx.font = '62px ' + EMOJI_FONT; ctx.textBaseline = 'middle';
      ctx.fillText('🥕', W / 2 - 178, ly + 4);
      ctx.fillStyle = C.choco; ctx.textAlign = 'left';
      ctx.font = '700 72px Fraunces, Georgia, serif';
      ctx.fillText("Rest'eco", W / 2 - 104, ly - 6);
      ctx.fillStyle = C.choco2; ctx.font = '700 30px Nunito, sans-serif';
      ctx.fillText("Cuisine ce qu'il te reste", W / 2 - 102, ly + 50);
      ctx.textAlign = 'center';
      return canvas;
    });
  }

  function toBlob(canvas) {
    return new Promise(function (resolve, reject) {
      try {
        canvas.toBlob(function (b) { b ? resolve(b) : reject(new Error('toBlob')); }, 'image/png');
      } catch (e) { reject(e); }
    });
  }

  function download(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.parentNode.removeChild(a); }, 1000);
  }

  /** Partage l'image si possible, sinon la télécharge. Renvoie 'shared', 'downloaded' ou 'cancelled'. */
  function shareCanvas(canvas, filename, text) {
    return toBlob(canvas).then(function (blob) {
      var file = null;
      try { file = new File([blob], filename, { type: 'image/png' }); } catch (e) { file = null; }
      if (file && navigator.canShare && navigator.share) {
        var ok = false;
        try { ok = navigator.canShare({ files: [file] }); } catch (e) { ok = false; }
        if (ok) {
          return navigator.share({ files: [file], title: "Rest'eco", text: text }).then(function () { return 'shared'; }, function (err) {
            if (err && err.name === 'AbortError') return 'cancelled';
            download(blob, filename); return 'downloaded';
          });
        }
      }
      download(blob, filename);
      return 'downloaded';
    });
  }

  /** Lien vers une recette, valable aussi dans un sous-dossier (GitHub Pages). */
  function recipeLink(id) {
    var base = location.origin + location.pathname.replace(/index\.html$/, '');
    return base + '?recette=' + encodeURIComponent(id);
  }

  root.RestecoShare = { W: W, H: H, drawStory: drawStory, toBlob: toBlob, shareCanvas: shareCanvas, recipeLink: recipeLink };
})(typeof window !== 'undefined' ? window : globalThis);
