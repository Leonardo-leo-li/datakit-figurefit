// SPDX-License-Identifier: MIT
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const fields = ['widthPx', 'heightPx', 'printMm', 'targetPpi'].map(byId);
  const presets = document.querySelectorAll('[data-width]');
  const labels = [...document.querySelectorAll('[data-zh]')].map(el => [el, el.textContent]);
  const drop = byId('drop');
  const thumb = byId('thumb');
  const file = byId('file');
  let zh = navigator.language.toLowerCase().startsWith('zh');
  let imageName = '';
  let imageUrl = '';
  let imageError = '';
  let reading = false;
  let version = 0;

  const t = (en, cn) => zh ? cn : en;
  const fmt = (value, digits = 2) => value.toLocaleString(zh ? 'zh-CN' : 'en-US', {
    maximumFractionDigits: digits, useGrouping: false
  });
  const set = (id, text) => { byId(id).textContent = text; };
  function clearResult(message) {
    byId('result').dataset.state = 'empty';
    set('badge', t('Waiting', '待检查'));
    for (const id of ['value', 'minimum', 'maximum', 'height']) set(id, '—');
    set('targetNote', '');
    byId('bar').style.width = '0%';
    set('advice', message);
  }

  function render() {
    for (const field of fields) field.removeAttribute('aria-invalid');
    for (const preset of presets) {
      preset.setAttribute('aria-pressed', String(+preset.dataset.width === +fields[2].value));
    }
    const errors = {
      badFile: t('Cannot read this image. Choose a valid PNG, JPEG or WebP file.',
        '无法读取。请选择有效的 PNG、JPEG 或 WebP 图片。'),
      tooMany: t('Please drop one image at a time.', '请一次只拖入一张图片。')
    };
    set('error', errors[imageError] || '');
    if (reading) return clearResult(t('Reading image…', '正在读取图片…'));
    if (!window.FigureFit) {
      return clearResult(t('Keep figurefit.js next to index.html and reopen the page.',
        '请把 figurefit.js 放在 index.html 同一目录下，然后重新打开。'));
    }
    const [width, height, mm, target] = fields.map(field => field.value.trim());
    let r;
    try {
      r = window.FigureFit.check(width, height, mm, target);
    } catch (e) {
      if (!(e instanceof RangeError) || !e.field) throw e;
      byId(e.field).setAttribute('aria-invalid', 'true');
      const pxError = t('Enter an integer from 1 to 1000000 for each pixel dimension.',
        '请填写图片宽高，像素数为 1 到 1000000 之间的整数。');
      const hints = {
        widthPx: pxError, heightPx: pxError,
        printMm: t('Enter 0.001 to 10000 mm with up to three decimal places.',
          '请输入 0.001 至 10000 毫米，最多保留三位小数。'),
        targetPpi: t('Enter a whole PPI value from 1 to 10000.', '请输入 1 至 10000 之间的整数 PPI。')
      };
      return clearResult(hints[e.field]);
    }

    byId('result').dataset.state = r.pass ? 'pass' : 'low';
    set('badge', r.pass ? t('Pass', '达标') : t('Below target', '未达标'));
    const veryClose = !r.pass && Number(fmt(r.ppi)) >= +target;
    const display = veryClose ? '< ' + target : r.ppi < 0.01 ? '< 0.01' : fmt(r.ppi);
    set('value', display);
    byId('value').classList.toggle('compact', display.length > 7);
    byId('bar').style.width = Math.min(100, r.ppi / target * 100 / 1.5) + '%';
    set('targetNote', t('Target ', '目标值 ') + target + ' PPI');
    set('minimum', r.minWidthPx + ' px');

    // Round the usable width down so the suggested value always passes.
    const maxUm = Math.floor(Number(width) * 25400 / Number(target));
    const max = fmt(maxUm / 1000, 3);
    set('maximum', max + ' mm');
    set('height', (r.printHeightMm < 0.001 ? '< 0.001' : fmt(r.printHeightMm, 3)) + ' mm');
    if (r.pass) {
      set('advice', t('At ' + mm + ' mm, this image meets your target. You can print it up to ' + max + ' mm wide.',
        '按 ' + mm + ' 毫米排版时，这张图片达标。保持目标分辨率时，宽度最多可设为 ' + max + ' 毫米。'));
    } else {
      set('advice', t('Short by ' + r.missingPx + ' px. Reduce the width to ' + max + ' mm or export the original at ' + r.minWidthPx + ' px wide or more.',
        '还差 ' + r.missingPx + ' 像素。请把宽度缩至 ' + max + ' 毫米，或从原稿重新导出至少 ' + r.minWidthPx + ' 像素宽的图片。'));
    }
  }

  function translate() {
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    for (const [el, en] of labels) el.textContent = t(en, el.dataset.zh);
    if (imageName) set('fileTitle', imageName);
    set('lang', t('中文', 'English'));
    render();
  }

  function forgetImage() {
    version++;
    imageName = imageError = '';
    reading = false;
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = '';
    thumb.removeAttribute('src');
    thumb.hidden = true;
    byId('icon').removeAttribute('hidden');
    file.value = '';
    const title = labels.find(([el]) => el.id === 'fileTitle');
    title[0].textContent = t(title[1], title[0].dataset.zh);
  }

  async function loadImage(files) {
    if (!files.length) return;
    const chosen = files[0];
    const count = files.length;
    forgetImage();
    const request = version;
    fields[0].value = fields[1].value = '';
    if (count !== 1) {
      imageError = 'tooMany';
      return render();
    }
    reading = true;
    render();
    let url;
    try {
      const signature = new Uint8Array(await chosen.slice(0, 12).arrayBuffer());
      const bytes = String.fromCharCode(...signature);
      const raster = bytes.startsWith('\x89PNG\r\n\x1a\n') || bytes.startsWith('\xff\xd8\xff') ||
        (bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP');
      if (!raster) throw new Error('Unsupported image');
      const img = new Image();
      url = URL.createObjectURL(chosen);
      img.src = url;
      await img.decode();
      if (request !== version) return;
      if (!img.naturalWidth || !img.naturalHeight) throw new Error('Missing dimensions');
      fields[0].value = img.naturalWidth;
      fields[1].value = img.naturalHeight;
      imageName = chosen.name;
      imageUrl = url;
      thumb.src = imageUrl;
      thumb.hidden = false;
      byId('icon').setAttribute('hidden', '');
      set('fileTitle', imageName);
    } catch {
      if (request === version) imageError = 'badFile';
    } finally {
      if (url && url !== imageUrl) URL.revokeObjectURL(url);
      if (request === version) {
        reading = false;
        render();
      }
    }
  }

  byId('lang').onclick = () => { zh = !zh; translate(); };
  byId('reset').onclick = () => {
    forgetImage();
    for (const field of fields) field.value = field.defaultValue;
    render();
  };
  for (const field of fields) field.oninput = () => {
    if (field === fields[0] || field === fields[1]) forgetImage();
    render();
  };
  for (const preset of presets) preset.onclick = () => {
    fields[2].value = preset.dataset.width;
    render();
  };
  drop.onclick = () => file.click();
  file.onchange = () => loadImage(file.files);
  drop.ondragover = event => { event.preventDefault(); drop.classList.add('drag'); };
  drop.ondragleave = () => drop.classList.remove('drag');
  drop.ondrop = event => {
    event.preventDefault();
    drop.classList.remove('drag');
    loadImage(event.dataTransfer.files);
  };
  translate();
})();
