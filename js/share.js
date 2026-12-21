/* Rest'eco : partage
 * Image au format story (1080 × 1920) dessinée dans un canvas.
 * Partage avec la Web Share API, sinon téléchargement.
 * Lien « Défier un ami » qui ouvre directement une recette (?recette=id).
 */
(function (root) {
  'use strict';

  var W = 1080, H = 1920;
  var C = { cream: '#FBF5EC', beige: '#F3E6D3', beige2: '#EADAC2', terraInk: '#A84E2F', choco: '#3E2C23', choco2: '#6B5A4E', white: '#FFFFFF' };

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

  /** Charge une image ; renvoie null si elle n'est pas disponible. */
  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) { resolve(null); return; }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }
  function svgUrl(svg) {
    if (svg.indexOf('xmlns=') === -1) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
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

  /** Dessine une image en la recadrant pour remplir la zone (comme object-fit: cover). */
  function drawCover(ctx, img, x, y, w, h) {
    var s = Math.max(w / img.width, h / img.height);
    var sw = w / s, sh = h / s;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  }

  /**
   * Dessine l'image de partage.
   * opts = { kicker, title, subtitle, photo, bigText, medal, stats: [{ value, label }] }
   */
  function drawStory(opts) {
    var logoSrc = 'icons/logo.svg';
    return Promise.all([loadFonts(), loadImage(opts.photo), loadImage(opts.medal ? svgUrl(opts.medal) : null), loadImage(logoSrc)]).then(function (res) {
      var photo = res[1], medal = res[2], logo = res[3];
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      ctx.textAlign = 'center';

      ctx.fillStyle = C.cream;
      ctx.fillRect(0, 0, W, H);

      // Visuel du haut : photo, sinon aplat avec médaille, niveau ou nom du plat
      var VH = 1080;
      if (photo) {
        drawCover(ctx, photo, 0, 0, W, VH);
      } else {
        ctx.fillStyle = C.beige;
        ctx.fillRect(0, 0, W, VH);
        if (medal) {
          ctx.drawImage(medal, (W - 520) / 2, (VH - 520) / 2, 520, 520);
        } else if (opts.bigText) {
          ctx.fillStyle = C.terraInk;
          ctx.beginPath(); ctx.arc(W / 2, VH / 2, 240, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.white; ctx.textBaseline = 'middle';
          ctx.font = '700 260px Fraunces, Georgia, serif';
          ctx.fillText(opts.bigText, W / 2, VH / 2 + 10);
        } else {
          ctx.fillStyle = C.choco; ctx.textBaseline = 'middle';
          ctx.font = '700 110px Fraunces, Georgia, serif';
          var big = wrap(ctx, opts.title || '', 860).slice(0, 4);
          var by = VH / 2 - (big.length - 1) * 64;
          big.forEach(function (l) { ctx.fillText(l, W / 2, by); by += 128; });
        }
      }

      // Étiquette
      ctx.textBaseline = 'middle';
      ctx.font = '800 36px Nunito, sans-serif';
      var kicker = (opts.kicker || '').toUpperCase();
      var kw = ctx.measureText(kicker).width + 72;
      ctx.fillStyle = C.terraInk;
      roundRect(ctx, (W - kw) / 2, VH - 40, kw, 80, 40); ctx.fill();
      ctx.fillStyle = C.white;
      ctx.fillText(kicker, W / 2, VH);

      // Titre et sous-titre
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = C.choco;
      ctx.font = '700 80px Fraunces, Georgia, serif';
      var lines = wrap(ctx, opts.title || '', 920).slice(0, 2);
      var y = VH + 160;
      lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += 92; });
      if (opts.subtitle) {
        ctx.fillStyle = C.choco2;
        ctx.font = '700 38px Nunito, sans-serif';
        wrap(ctx, opts.subtitle, 900).slice(0, 2).forEach(function (l) { ctx.fillText(l, W / 2, y + 4); y += 52; });
      }

      // Chiffres
      var stats = (opts.stats || []).slice(0, 2);
      if (stats.length) {
        var cw = stats.length === 1 ? 560 : 440, gap = 32;
        var total = stats.length * cw + (stats.length - 1) * gap;
        var x0 = (W - total) / 2, cy = Math.max(y + 32, 1470);
        stats.forEach(function (s, i) {
          var x = x0 + i * (cw + gap);
          ctx.fillStyle = C.white;
          roundRect(ctx, x, cy, cw, 180, 24); ctx.fill();
          ctx.fillStyle = C.terraInk;
          ctx.font = '700 56px Fraunces, Georgia, serif';
          ctx.fillText(s.value, x + cw / 2, cy + 92);
          ctx.fillStyle = C.choco2;
          ctx.font = '700 30px Nunito, sans-serif';
          ctx.fillText(s.label, x + cw / 2, cy + 142);
        });
      }

      // Logo et signature
      if (logo) ctx.drawImage(logo, (W - 340) / 2, 1748, 340, 72);
      else { ctx.fillStyle = C.choco; ctx.font = '700 64px Fraunces, Georgia, serif'; ctx.fillText('Rest’eco', W / 2, 1806); }
      ctx.fillStyle = C.choco2; ctx.font = '700 28px Nunito, sans-serif';
      ctx.fillText('Cuisine ce qu’il te reste', W / 2, 1866);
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
          return navigator.share({ files: [file], title: 'Rest’eco', text: text }).then(function () { return 'shared'; }, function (err) {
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
