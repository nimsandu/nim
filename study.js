/* Small, input-driven examples. No timers or live app embeds. */
(() => {
  const demo = document.querySelector('[data-demo]');
  const input = demo.querySelector('input');
  const output = demo.querySelector('output');
  const canvas = demo.querySelector('canvas');
  const c = canvas.getContext('2d');
  if (!c) return;

  function render() {
    const n = input.valueAsNumber;
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (demo.dataset.demo === 'bitpaint') {
      output.value = 'Every ' + n + ' pixels';
      c.fillStyle = '#f8b3ca';
      for (let y = 0; y < 14; y++) for (let x = 0; x < 72; x++) {
        if ((x + y) % n === 0) c.fillRect(x * 10, y * 10, 10, 10);
      }
      return;
    }
    if (demo.dataset.demo === 'cozy-dots') {
      output.value = n + '%';
      c.font = 'bold 19px monospace';
      c.fillText('19:42', 8, 16);
      const mask = c.getImageData(0, 0, 72, 20).data;
      c.clearRect(0, 0, 720, 140);
      for (let y = 0; y < 20; y++) for (let x = 0; x < 72; x++) {
        const lit = mask[(y*72 + x) * 4 + 3] > 120;
        c.fillStyle = lit ? '#ffeeaf' : '#cf6080';
        c.globalAlpha = lit ? n / 100 : .18 + .12 * Math.sin(x*.13 + y*.4);
        c.beginPath();
        c.arc(5 + x*10, 4 + y*7, lit ? 3.2 : 2.3, 0, Math.PI*2);
        c.fill();
      }
      c.globalAlpha = 1;
      return;
    }
    const drill = demo.dataset.demo === 'deepbolt';
    const timer = demo.dataset.demo === 'study-timer';
    const value = drill ? n/100 : timer ? n/10 : (2 - n/60)/4;
    output.value = drill ? n + '% · ' + Math.round(value*1200) + ' m'
      : timer ? n + ' min · ' + Math.round(n*60) + ' s' : n + ' s · ' + +(100*value).toFixed(1) + '%';
    c.fillStyle = '#34415a';
    c.fillRect(36, 52, 648, 36);
    c.fillStyle = drill ? '#52dcff' : '#a5dac8';
    c.fillRect(36, 52, 648*value, 36);
    c.fillStyle = '#0a1226';
    const steps = drill ? 20 : timer ? 10 : 4;
    for (let i = 1; i < steps; i++) c.fillRect(36 + i*648/steps, 52, 4, 36);
    if (drill) {
      c.fillStyle = '#ffc541';
      c.fillRect(32 + 648*value, 38, 8, 64);
    }
  }
  input.addEventListener('input', render);
  demo.hidden = false;
  render();
})();
