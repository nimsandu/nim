// Standalone portfolio example. Only the title and poem reach the canvas.
(() => {
  const studio = document.querySelector('[data-verse]');
  const title = studio.querySelector('input');
  const verse = studio.querySelector('textarea');
  const canvas = studio.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const papers = [...studio.querySelectorAll('[aria-pressed]')];
  const save = studio.querySelector('[data-download]');
  const status = studio.querySelector('output');
  const palette = [
    ['#271526', '#6b3047', '#fff2dd', '#f5bc95'],
    ['#132c2d', '#345b51', '#fff6e2', '#c4e0b6'],
    ['#efe2ce', '#faf4e8', '#372431', '#8a463a']
  ];
  let paper = 0;
  const family = '"Cormorant Garamond", Georgia, serif';

  function wrap(line, width) {
    const rows = [];
    let row = '';
    for (const word of line.split(/(\s+)/)) {
      if (ctx.measureText(row + word).width > width) {
        if (row.trim()) rows.push(row.trimEnd());
        row = '';
        if (!word.trim()) continue;
      }
      for (const char of word) {
        if (ctx.measureText(row + char).width > width) {
          rows.push(row);
          row = '';
        }
        row += char;
      }
    }
    rows.push(row);
    return rows;
  }

  function draw() {
    const [base, wash, ink, accent] = palette[paper];
    const gradient = ctx.createLinearGradient(160, 1350, 880, 0);
    gradient.addColorStop(0, base);
    gradient.addColorStop(1, wash);
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,1080,1350);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(906,162,56,0,2*Math.PI);
    ctx.moveTo(108,162);
    ctx.lineTo(962,162);
    ctx.stroke();
    ctx.fillStyle = ink;
    const maxWidth = 864;
    const lines = verse.value.trimEnd().split('\n');
    let size = 70, rows, heading, height;
    do {
      ctx.font = 'italic 400 ' + Math.round(1.3*size) + 'px ' + family;
      heading = title.value.trim() ? wrap(title.value.trim(),maxWidth) : [];
      ctx.font = '400 ' + size + 'px ' + family;
      rows = lines.flatMap(line => wrap(line,maxWidth));
      height = size*(heading.length*1.55 + rows.length*1.25 + 1);
      if (height <= 920) break;
      size -= 2;
    } while (size >= 36);
    save.disabled = height > 920 || !verse.value.trim();
    status.value = height > 920 ? 'Remove a few lines to fit the card.'
      : save.disabled ? 'Add a line to download your poem.' : '';
    if (save.disabled) {
      ctx.font = 'italic 400 56px ' + family;
      ctx.fillText(status.value,108,675,maxWidth);
      canvas.setAttribute('aria-label',status.value);
      return;
    }
    let y = 705 - height/2;
    ctx.font = 'italic 400 ' + Math.round(1.3*size) + 'px ' + family;
    for (const line of heading) {
      y += size*1.55;
      ctx.fillText(line,108,y);
    }
    y += size;
    ctx.font = '400 ' + size + 'px ' + family;
    for (const line of rows) {
      y += size*1.25;
      ctx.fillText(line,108,y);
    }
    ctx.fillStyle = accent;
    ctx.fillRect(108,1225,100,3);
    canvas.setAttribute('aria-label',title.value + ' — ' + verse.value);
  }

  let pending;
  function refresh() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(draw);
  }
  title.addEventListener('input',refresh);
  verse.addEventListener('input',refresh);
  papers.forEach((button,i) => button.addEventListener('click',() => {
    paper = i;
    papers.forEach((b,j) => b.setAttribute('aria-pressed',String(i === j)));
    draw();
  }));
  save.onclick = () => {
    draw();
    if (save.disabled) return;
    // Keep the download within the click for browsers requiring a user gesture.
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'poem.png';
    link.click();
  };
  studio.hidden = false;
  draw();
  document.fonts.ready.then(draw);
})();
