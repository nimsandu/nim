// Small, input-driven models of the interactions discussed in each study.
(() => {
  'use strict';
  document.querySelectorAll('[data-lab]').forEach(setup);

  // All screens remain readable in document order without JavaScript.
  document.querySelectorAll('.mode-options').forEach(options => {
    const buttons = [...options.querySelectorAll('button')];
    function show(selected) {
      buttons.forEach(button => {
        const active = button === selected;
        button.setAttribute('aria-pressed', String(active));
        document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
      });
    }
    buttons.forEach(button => button.addEventListener('click', () => show(button)));
    show(buttons[0]);
    options.hidden = false;
  });

  function setup(lab) {
    const get = selector => lab.querySelector(selector);
    const all = selector => [...lab.querySelectorAll(selector)];

    function calendar() {
      const grid = get('.month-days');
      const heading = get('.month-controls strong');
      const launch = new Date(2025, 2, 29);
      let month;
      function show(date) {
        month = date;
        const year = date.getFullYear(), m = date.getMonth();
        const start = new Date(year, m, 1).getDay();
        const count = new Date(year, m + 1, 0).getDate();
        const dates = Array.from({length:count}, (_, i) => i + 1);
        const cells = ['S','M','T','W','T','F','S', ...Array(start).fill(null), ...dates];
        grid.replaceChildren(...cells.map((day,i) => {
          const cell = document.createElement(i < 7 ? 'b' : 'span');
          cell.textContent = day;
          if (day === launch.getDate() && year === launch.getFullYear() && m === launch.getMonth()) {
            cell.className = 'launch-day';
          }
          return cell;
        }));
        heading.textContent = date.toLocaleDateString('en-US',{month:'long',year:'numeric'});
        heading.setAttribute('aria-label',heading.textContent + ', ' + count + ' days');
      }
      for (const button of all('[data-step]')) {
        button.onclick = () => show(new Date(month.getFullYear(), month.getMonth()+Number(button.dataset.step), 1));
      }
      get('[data-reset]').onclick = () => show(launch);
      show(launch);
    }

    function restore() {
      const buttons = all('button');
      const title = 'The Platform';
      const key = word => title + '__Rain on the ' + word + ' train home.';
      const saved = new Set([key('last')]);
      function choose(i) {
        const word = i === 1 ? 'first' : 'last';
        buttons.forEach((b,j) => b.setAttribute('aria-pressed',String(i===j)));
        get('.draft-page').classList.toggle('new-colour', i===2);
        get('.draft-page em').textContent = word;
        get('output').value = saved.has(key(word))
          ? 'Same title and text. Skip this copy.'
          : 'The line changed. Keep both drafts.';
      }
      buttons.forEach((b,i) => b.onclick = () => choose(i));
      choose(0);
    }

    function drill() {
      const slider = get('input'), output = get('output'), log = get('.drill-log');
      const add = get('[data-add]'), miss = get('[data-miss]');
      const turns = [];
      const metres = () => Math.round(slider.valueAsNumber / 100 * 1200);
      function preview() {
        const n = slider.valueAsNumber;
        const tier = n >= 70 ? 'Legendary' : n >= 45 ? 'Rare' : n >= 20 ? 'Uncommon' : 'Common';
        output.value = n + '% · ' + tier + ' · ' + metres() + ' m';
        get('.shaft').style.setProperty('--depth',n + '%');
        slider.setAttribute('aria-valuetext',output.value);
      }
      function total() {
        const count = turns.length;
        const depth = turns.reduce((sum,m) => sum+m,0);
        add.disabled = miss.disabled = count === 7;
        log.textContent = count
          ? count + '/7 · ' + depth.toLocaleString('en-US') + ' m · ' + Math.round(depth/(count*1200)*100) + '% efficiency'
          : '0/7 · Surface · 0 m';
      }
      add.onclick = () => { turns.push(metres()); total(); };
      miss.onclick = () => { turns.push(0); total(); };
      get('[data-reset]').onclick = () => { turns.length = 0; slider.value = 25; preview(); total(); };
      slider.oninput = preview;
      preview();
      total();
    }

    function collage() {
      const layers = all('.paper-layers img');
      const buttons = all('.lab-buttons button');
      buttons.forEach((button,i) => {
        button.onclick = () => {
          layers[i].hidden = !layers[i].hidden;
          button.setAttribute('aria-pressed',String(!layers[i].hidden));
          const names = buttons.filter((_,j) => !layers[j].hidden).map(b => b.textContent);
          get('.paper-layers').setAttribute('aria-label',names.join(', ') || 'Transparent canvas');
        };
      });
    }

    function press() {
      // Each column is a letter. The four rows are actual prints from the project.
      const buttons = all('.press-strip button');
      const variants = buttons.map(() => 0);
      const status = get('[role=status]');
      function cut(i) {
        variants[i] = (variants[i]+1)%4;
        buttons[i].style.backgroundPositionY = (100*variants[i]/3) + '%';
        buttons[i].style.rotate = ((i*7+variants[i]*3)%13-6) + 'deg';
      }
      buttons.forEach((button,i) => {
        button.style.backgroundPositionX = 25*i+'%';
        button.onclick = () => {
          cut(i);
          status.textContent = button.getAttribute('aria-label') + ', print ' + (variants[i]+1) + ' of 4';
        };
      });
      get('[data-shuffle]').onclick = () => {
        buttons.forEach((_,i) => {
          variants[i] += Math.floor(Math.random()*3);
          cut(i);
        });
        status.textContent = 'New prints ' + variants.map(v => v+1).join(', ');
      };
    }

    function bloom() {
      const frame = get('.bloom-compare');
      const slider = get('input');
      const buttons = all('button');
      const right = get('img+img');
      const label = get('.bloom-labels span:last-child');
      function update() {
        frame.style.setProperty('--split', slider.value + '%');
        slider.setAttribute('aria-valuetext', slider.value + '% Dark, ' + (100 - slider.value) + '% ' + label.textContent);
      }
      slider.oninput = update;
      buttons.forEach(button => button.onclick = () => {
        const scheme = button.textContent;
        buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        right.src = '/img/projects/bloom-' + scheme.toLowerCase() + '.webp';
        right.alt = 'Bloom in ' + scheme;
        label.textContent = scheme;
        if (slider.valueAsNumber > 95) slider.value = 50;
        update();
      });
      update();
    }

    // The same three questions the app asks about each class in an updated timetable.
    function merge() {
      const picks = {local:'edited', remote:'changed'};
      const mine = {
        same:['Mon 9:00, Hall A','As you imported it'],
        edited:['Tue 11:00, Hall A','You moved it'],
        deleted:['Not in your calendar','You deleted it']
      };
      const theirs = {same:['Mon 9:00, Hall A','Same as before'], changed:['Mon 9:00, Hall C','Moved to a new room']};
      const result = () => {
        if (picks.remote === 'same') return 'Nothing to do. Your copy stays as it is.';
        if (picks.local === 'same') return 'Safe to update. You never touched this class, so Hall C goes in once you confirm.';
        if (picks.local === 'deleted') return 'It stays deleted. You removed it on purpose.';
        return 'SemMap asks you. You both changed it, so you choose which one to keep.';
      };
      function show() {
        [get('[data-mine]').textContent,get('[data-mine-note]').textContent] = mine[picks.local];
        [get('[data-theirs]').textContent,get('[data-theirs-note]').textContent] = theirs[picks.remote];
        for (const name of ['local','remote']) {
          all(`button[data-${name}]`).forEach(b => b.setAttribute('aria-pressed',String(b.dataset[name] === picks[name])));
        }
        get('.merge-result').textContent = result();
      }
      for (const name of ['local','remote']) {
        all(`button[data-${name}]`).forEach(b => b.onclick = () => { picks[name] = b.dataset[name]; show(); });
      }
      show();
    }

    ({calendar,restore,drill,collage,press,bloom,merge})[lab.dataset.lab]();
    lab.hidden = false;
  }
})();
