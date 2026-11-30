// Mitlaufendes Schaubild des Algorithmus (HTML/CSS-Flussdiagramm).
// Erledigte Schritte oben kompakt mit nachgezeichnetem Weg, aktueller Schritt groß, Rest klein und blass.
import { STEPS, CATEGORIES, evaluate } from './algorithm.js';
import { gl } from './glossary.js';

const OUT = {
  III: { cls: 'out-gruen', txt: 'SK III' }, EX: { cls: 'out-schwarz', txt: 'Tot' },
  I: { cls: 'out-rot', txt: 'SK I' }, II: { cls: 'out-gelb', txt: 'SK II' },
  ABBRUCH: { cls: 'out-abbruch', txt: 'Nicht sichten' }, ACTION_NEXT: { cls: 'out-act', txt: 'Blut­stillung' },
};
// Für jeden Schritt: welcher Zweig geht zur Seite, welcher nach unten?
function branches(s) {
  if (s.yes === 'next') return { sideOn: false, side: s.no, sideLbl: 'nein', downLbl: 'ja' };
  return { sideOn: true, side: s.yes, sideLbl: 'ja', downLbl: 'nein' };
}

export class FlowChart {
  constructor(el) {
    this.el = el;
    el.classList.add('fc');
    this.body = document.createElement('div');
    this.body.className = 'fc-body';
    this.after = document.createElement('div');
    this.after.className = 'fc-after';
    el.append(this.body, this.after);
    this.body.innerHTML = STEPS.map((s, i) => {
      const b = branches(s);
      const o = OUT[b.side];
      return `<div class="fc-row" data-i="${i}">
          <div class="fc-node"><div class="fc-in">
            ${s.tag ? `<span class="tag tag-${s.tag === '!' ? 'W' : s.tag}">${s.tag}</span>` : ''}
            <span class="fc-q"></span>
            <span class="fc-hint">${s.hint ? gl(s.hint) : ''}${s.action ? `<b class="fc-act">Bei Ja: ${gl(s.action)}</b>` : ''}</span>
            <span class="fc-find" hidden></span>
          </div></div>
          <div class="fc-side"><span class="fc-lbl">${b.sideLbl}</span></div>
          <div class="fc-out ${o.cls}">${o.txt}${b.side === 'ACTION_NEXT' ? '<span class="fc-ret">↩ weiter</span>' : ''}</div>
        </div>
        <div class="fc-down" data-d="${i}"><span class="fc-lbl">${b.downLbl}</span></div>`;
    }).join('') + `<div class="fc-row fc-final"><div class="fc-out out-gelb fc-end">SK II · Dringliche Behandlung</div></div>`;
  }

  // state: { answers, kind, find?: (step) => string|null, wrong?: Set<stepIndex> }
  update({ answers, kind, find = null, wrong = null }) {
    const ev = evaluate(answers);
    const cur = ev.done ? -1 : ev.stepIndex;
    this.el.classList.toggle('fc-done', ev.done);
    this.el.querySelectorAll('.fc-row[data-i]').forEach((row) => {
      const i = +row.dataset.i;
      const s = STEPS[i];
      const b = branches(s);
      const a = answers[i];
      const answered = i < answers.length;
      const wentSide = answered && (b.sideOn ? a : !a);
      const isEnd = ev.done && i === ev.stepIndex;
      row.className = 'fc-row ' + (i === cur ? 'is-cur' : answered ? 'is-done' : 'is-todo');
      row.classList.toggle('side-taken', wentSide);
      row.classList.toggle('is-end', isEnd && !(i === STEPS.length - 1 && ev.result === 'II'));
      row.classList.toggle('is-wrong', !!wrong?.has(i));
      row.querySelector('.fc-q').innerHTML = gl(kind && s.qKind ? s.qKind : s.q);
      const f = row.querySelector('.fc-find');
      const ft = i === cur && find ? find(s) : null;
      f.hidden = !ft; f.textContent = ft || '';
      const down = this.el.querySelector(`[data-d="${i}"]`);
      const contAfterSide = wentSide && b.side === 'ACTION_NEXT';
      row.classList.toggle('side-taken', wentSide);
      down.className = 'fc-down' + (answered && (!wentSide || contAfterSide) ? ' taken' : '') + (i >= cur && cur >= 0 ? ' todo' : '');
    });
    const fin = this.el.querySelector('.fc-final');
    fin.className = 'fc-row fc-final' + (ev.done && ev.result === 'II' && ev.stepIndex === STEPS.length - 1 ? ' is-end' : '') + (ev.done ? '' : ' is-todo');
    // Aktuellen Schritt (oder Ergebnis) ins obere Drittel holen
    const target = this.el.querySelector('.is-cur') || this.el.querySelector('.is-end') || fin;
    requestAnimationFrame(() => {
      const top = target.offsetTop - this.el.clientHeight * (ev.done ? 0.45 : 0.22);
      this.el.scrollTo({ top: Math.max(0, top), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    return ev;
  }
}

export const resultInfo = (id) => CATEGORIES[id];
