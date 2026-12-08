(function () {
  'use strict';

  const C = window.Content;
  const L = window.Logic;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const app = $('#app');
  const sheets = $('#sheets');
  const notes = $('#notes');
  const ORDER = Object.keys(C.notes);
  const TEXT_LIMIT = 5;
  const RESEND_SECONDS = 30;
  const CHECK_STEPS = ['Checking your ID', 'Comparing your selfie', 'Finishing up'];
  const CHECK_STEP_MS = 1800;
  const desktop = window.matchMedia('(min-width: 900px)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const esc = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  const freshState = () => ({
    dob: L.emptyDob(),
    iso: 'PL',
    phone: '',
    codeFor: '',        // number the last code went to
    verifiedPhone: '',  // number confirmed with a code
    textsSent: 0,
    resendAt: 0,
    email: '',
    emailConfirmed: '', // address the customer confirmed
    work: '',
    pep: '',
    idCheck: 'todo',    // todo | checking | verified
    checkStarted: 0,
    resultSeen: false,  // the result animation plays once
  });

  let state = freshState();
  let current = '';
  let cleanups = [];
  let reviewTimer = 0;

  const country = () => C.countries.find((c) => c[0] === state.iso);
  const phoneCheck = () => L.checkPhone(state.phone, state.iso, country()[1]);
  const isPhoneVerified = () => {
    const p = phoneCheck();
    return p.ok && p.e164 === state.verifiedPhone;
  };

  /* ---------- Icons ---------- */
  const PATHS = {
    back: 'M15 5l-7 7 7 7', next: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6', close: 'M6 6l12 12M18 6L6 18',
    check: 'M5 13l4 4L19 7', clock: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    id: 'M3 5h18v14H3zM8 10.5a1.5 1.5 0 100 .01M5.5 16c.5-2 4.500-2 5 0M14 10h4M14 14h4',
    face: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 10v.01M15 10v.01M9 14.500c1.500 1.500 4.500 1.500 6 0',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

  /* ---------- Layout helpers ---------- */
  const heading = (text, lead = '') =>
    `<h1 tabindex="-1">${text}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}`;

  /* A "W" drawn as a route, with the destination as a dot. */
  const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 11l5.500 12L16 13l5.500 10L26 14"/><circle cx="26.500" cy="7" r="2.800"/></svg>`;
  const brandBar = () => `<div class="brand"><span>${LOGO}</span>${esc(C.brand)}</div>`;

  function layout(id, content, actions = '') {
    const share = ORDER.indexOf(id) / (ORDER.length - 1);
    return `
      ${brandBar()}
      <div class="topbar">
        <button class="icon-btn" type="button" data-back aria-label="Back">${icon('back')}</button>
        <div class="progress" role="progressbar" aria-label="Sign-up progress" aria-valuemin="0" aria-valuemax="100"
          aria-valuenow="${Math.round(share * 100)}"><i style="transform:scaleX(${share})"></i></div>
      </div>
      <div class="content">${content}</div>
      ${actions ? `<div class="actions">${actions}</div>` : ''}`;
  }

  const row = (name, title, text, cls = '') =>
    `<li><span class="ico ${cls}">${icon(name)}</span><div><strong>${title}</strong><small>${text}</small></div></li>`;

  function setMessage(root, text, isError) {
    const msg = $('.msg', root);
    msg.textContent = text;
    msg.classList.toggle('error', Boolean(isError));
    const box = $('.control, .code', root);
    if (box) box.classList.toggle('bad', Boolean(isError));
    const input = $('input', root);
    if (input) input.setAttribute('aria-invalid', String(Boolean(isError)));
  }

  /* Start screen key visual: money flies from a city to a home across the globe. */
  const coin = (cls, x, y, r, sign) => `<g transform="translate(${x} ${y}) rotate(-10)"><g class="coin ${cls}">
      <circle class="edge" cx="${r * 0.12}" cy="${r * 0.14}" r="${r}"/><circle class="face" r="${r}"/>
      <circle class="rim" r="${r * 0.82}"/><text y="${r * 0.34}" font-size="${r}">${sign}</text></g></g>`;
  const pin = (cls, x, sign) => `<g class="pin ${cls}">
      <path d="M${x} 222l-13-20h26z"/><circle cx="${x}" cy="180" r="27"/>
      <text x="${x}" y="188" font-size="23">${sign}</text></g>`;
  const cloud = (x, y, scale) =>
    `<path class="cloud" transform="translate(${x} ${y}) scale(${scale})" d="M14 34a14 14 0 010-28 20 20 0 0137-3 16 16 0 0119 31z"/>`;
  const keyVisual = () => `
    <div class="hero" aria-hidden="true">
      <svg viewBox="0 0 390 400" preserveAspectRatio="xMidYMax meet">
        <circle class="sun" cx="195" cy="176" r="158"/>
        ${cloud(34, -62, 1.15)}${cloud(268, -96, 0.75)}${cloud(8, 78, 0.8)}${cloud(300, 34, 1)}${cloud(164, 148, 0.7)}
        <path class="route" d="M84 148C130 30 260 30 306 148"/>
        <g transform="rotate(-23 88 274)">
          <path class="building" d="M58 280v-34h19v34zM77 280v-52h22v52zM99 280v-25h19v25z"/>
          <path class="windows" d="M65 254v4M70 265v4M84 237v5M92 237v5M84 250v5M92 250v5M106 262v4M111 262v4"/>
        </g>
        <g transform="rotate(23 302 274)">
          <path class="building" d="M282 280v-29h40v29z"/><path class="roof" d="M275 254l27-25 27 25z"/>
          <path class="door" d="M297 280v-17h11v17z"/>
        </g>
        <g class="globe">
          <circle cx="195" cy="520" r="270"/>
          <ellipse cx="195" cy="520" rx="92" ry="270"/><ellipse cx="195" cy="520" rx="188" ry="270"/>
          <ellipse cx="195" cy="520" rx="270" ry="112"/><ellipse cx="195" cy="520" rx="270" ry="198"/>
        </g>
        ${pin('from', 76, 'zł')}
        <circle class="ripple" cx="314" cy="180" r="27"/>
        ${pin('to', 314, '€')}
        <g class="plane"><path class="wing" d="M28 0L-24-21-12 0z"/><path class="body" d="M28 0L-24 21-12 0z"/></g>
        ${coin('big', 82, 340, 49, '£')}
        ${coin('mid', 305, 338, 36, '$')}
        ${coin('small', 217, 315, 24, '₴')}
      </svg>
    </div>`;

  /* Shown while the (simulated) identity check runs. */
  const checkingView = () => `
    <div class="scan" aria-hidden="true">
      <svg viewBox="0 0 200 124">
        <rect class="photo" x="16" y="24" width="60" height="76" rx="10"/>
        <circle class="face" cx="46" cy="52" r="12"/><path class="face" d="M26 92c2-28 38-28 40 0z"/>
        <path class="lines" d="M94 36h84M94 58h62M94 80h74"/>
      </svg>
      <i class="beam"></i>
    </div>
    ${heading('Checking your identity', "You don't need to do anything. The result will appear here in a few seconds.")}
    <ul class="rows checks">
      ${CHECK_STEPS.map((text) => `<li><span class="ico">${icon('check')}<i class="spinner"></i></span>
        <div><strong>${text}</strong><small></small></div></li>`).join('')}
    </ul>
    <p class="sr-only" role="status"></p>`;

  function mountChecking(el) {
    let shown = -1;
    const update = () => {
      const step = Math.min(CHECK_STEPS.length - 1, Math.floor((Date.now() - state.checkStarted) / CHECK_STEP_MS));
      if (step === shown) return;
      shown = step;
      $$('.checks li', el).forEach((li, i) => {
        li.className = i < step ? 'past' : i === step ? 'active' : 'next';
        $('.ico', li).classList.toggle('done', i < step);
        $('small', li).textContent = i < step ? 'Done' : i === step ? 'In progress' : 'Up next';
      });
      $('.sr-only', el).textContent = `${CHECK_STEPS[step]}, in progress`;
    };
    update();
    const timer = setInterval(update, 150);
    cleanups.push(() => clearInterval(timer));
  }

  /* Runs `submit` from the main button and from the Enter key. */
  function onSubmit(el, submit) {
    $('[data-next]', el).addEventListener('click', submit);
    $('input', el).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });
  }

  /* ---------- Screens ---------- */
  const screens = {
    welcome: {
      html: () => `
        ${brandBar()}
        ${keyVisual()}
        <div class="content">
          <div>${heading('Send money home', 'Open your account to make your first transfer.')}</div>
        </div>
        <div class="actions"><button class="btn primary" type="button" data-next>Create account</button></div>`,
      mount(el) { $('[data-next]', el).addEventListener('click', () => go('dob')); },
    },

    dob: {
      html: () => layout('dob', `
        ${heading('When were you born?', 'Use the date on your ID.')}
        <div class="field">
          <label for="dob">Date of birth</label>
          <div class="control"><input id="dob" inputmode="numeric" autocomplete="bday" placeholder="DD.MM.YYYY"
            aria-describedby="dob-msg" value="${esc(L.formatDob(state.dob))}"></div>
          <p class="msg" id="dob-msg" role="status"></p>
        </div>`, '<button class="btn primary" type="button" data-next>Continue</button>'),
      mount(el) {
        const input = $('#dob', el);
        input.addEventListener('input', () => {
          const { state: next, hint } = L.applyDobInput(state.dob, input.value);
          state.dob = next;
          const text = L.formatDob(next);
          if (input.value !== text) {
            input.value = text;
            input.setSelectionRange(text.length, text.length);
          }
          const result = L.checkDob(next);
          if (hint) setMessage(el, hint, true);
          else setMessage(el, result.status === 'invalid' ? result.message : '', result.status === 'invalid');
        });
        onSubmit(el, () => {
          const result = L.checkDob(state.dob);
          if (result.status === 'ok') return go('phone');
          setMessage(el, result.message, true);
          input.focus();
        });
      },
    },

    phone: {
      html: () => layout('phone', `
        ${heading("What's your mobile number?", "We'll text you a code to check it's yours.")}
        <div class="field">
          <label for="phone">Mobile number</label>
          <div class="control">
            <button class="prefix" type="button" data-country></button>
            <input id="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="Number"
              aria-describedby="phone-msg" value="${esc(L.formatPhone(state.phone, state.iso))}">
          </div>
          <p class="msg" id="phone-msg" role="status"></p>
        </div>`, '<button class="btn primary" type="button" data-next>Continue</button>'),
      mount(el) {
        const input = $('#phone', el);
        const prefix = $('[data-country]', el);
        let showErrors = false;

        const paintPrefix = () => {
          const code = L.dialCode(state.iso);
          prefix.innerHTML = `${state.iso} +${code}${icon('down')}`;
          prefix.setAttribute('aria-label', `Country code: ${country()[1]}, +${code}. Change`);
        };
        const validate = () => {
          const result = phoneCheck();
          // While typing, only flag numbers that are already too long.
          const show = !result.ok && (showErrors || /too long/.test(result.message));
          setMessage(el, show ? result.message : '', show);
          return result;
        };
        paintPrefix();

        input.addEventListener('input', () => {
          const pasted = L.readInternational(input.value, C.countries.map((c) => c[0]));
          if (pasted) {
            state.iso = pasted.iso;
            state.phone = pasted.national;
            paintPrefix();
            // Keep a typed "+48" visible until the number itself starts.
            if (pasted.national) input.value = L.formatPhone(state.phone, state.iso);
          } else if (/^\s*(\+|00)/.test(input.value)) {
            state.phone = input.value.replace(/\D/g, '');
          } else {
            state.phone = input.value.replace(/\D/g, '');
            const atEnd = input.selectionStart === input.value.length;
            const text = L.formatPhone(state.phone, state.iso);
            if (atEnd && input.value !== text) input.value = text;
          }
          validate();
        });
        input.addEventListener('blur', () => {
          if (state.phone) input.value = L.formatPhone(state.phone, state.iso);
        });

        prefix.addEventListener('click', () => openCountries((iso) => {
          state.iso = iso;
          paintPrefix();
          input.value = L.formatPhone(state.phone, iso);
          if (state.phone) validate();
        }));

        onSubmit(el, () => {
          showErrors = true;
          const result = validate();
          if (!result.ok) return input.focus();
          if (isPhoneVerified()) return go('email');
          input.blur();
          openPhoneConfirm(result, input);
        });
      },
    },

    code: {
      html: () => {
        const number = esc(phoneCheck().display || '');
        return layout('code', `
          ${heading('Enter the code', `We've sent a 6-digit code to <strong>${number}</strong>, unless it's already linked to an account.`)}
          <div class="code">
            <input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"
              aria-label="6-digit code" aria-describedby="code-msg">
            <div class="cells" aria-hidden="true">${'<i></i>'.repeat(6)}</div>
          </div>
          <p class="msg" id="code-msg" role="status"></p>
          <div class="demo-note"><span>Demo code: <strong>${C.demoCode}</strong></span>
            <button class="text-btn" type="button" data-fill>Fill in</button></div>
          <div class="links">
            <button class="text-btn" type="button" data-change>Wrong number? Change number</button>
            <button class="text-btn" type="button" data-resend></button>
          </div>`);
      },
      mount(el) {
        const input = $('#code', el);
        const resend = $('[data-resend]', el);
        const cells = $$('.cells i', el);

        const paint = () => {
          cells.forEach((cell, i) => {
            cell.textContent = input.value[i] || '';
            cell.classList.toggle('next', i === Math.min(input.value.length, 5));
          });
        };
        const onInput = () => {
          input.value = input.value.replace(/\D/g, '').slice(0, 6);
          paint();
          setMessage(el, '', false);
          if (input.value.length < 6) return;
          if (input.value !== C.demoCode) {
            setMessage(el, "That code isn't right. Check it and try again.", true);
            return;
          }
          state.verifiedPhone = state.codeFor;
          // Replaces this step in the browser history, so going back leads to the number.
          go('email', { replace: true });
        };
        input.addEventListener('input', onInput);
        input.addEventListener('focus', () => {
          input.setSelectionRange(input.value.length, input.value.length);
        });
        $('[data-fill]', el).addEventListener('click', () => { input.value = C.demoCode; onInput(); });
        $('[data-change]', el).addEventListener('click', back);

        const tick = () => {
          const left = Math.ceil((state.resendAt - Date.now()) / 1000);
          const limit = state.textsSent >= TEXT_LIMIT;
          resend.disabled = limit || left > 0;
          resend.textContent = limit ? "You've reached the text limit"
            : left > 0 ? `Send a new code in ${left}s` : 'Send a new code';
        };
        resend.addEventListener('click', () => {
          state.codeFor = '';
          sendCode(phoneCheck().e164);
          input.value = '';
          paint();
          setMessage(el, 'New code sent. In this demo, the code stays the same.', false);
          tick();
        });
        const timer = setInterval(tick, 500);
        cleanups.push(() => clearInterval(timer));
        paint();
        tick();
      },
    },

    email: {
      html: () => layout('email', `
        ${heading("What's your email?", "We'll use it for receipts and account updates.")}
        <div class="field">
          <label for="email">Email address</label>
          <div class="control"><input id="email" type="text" inputmode="email" autocomplete="email"
            autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="name@example.com"
            aria-describedby="email-msg" value="${esc(state.email)}"></div>
          <p class="msg" id="email-msg" role="status"></p>
          <div data-hint aria-live="polite"></div>
        </div>`, '<button class="btn primary" type="button" data-next>Continue</button>'),
      mount(el) {
        const input = $('#email', el);
        const hint = $('[data-hint]', el);
        let showErrors = false;

        const validate = () => {
          const result = L.checkEmail(input.value);
          state.email = result.value;
          setMessage(el, showErrors ? result.message : '', showErrors && !result.ok);
          if (result.suggestion) {
            hint.innerHTML = `<div class="hint-card">Did you mean<br>
              <button class="text-btn" type="button">${esc(result.suggestion)}</button></div>`;
            $('button', hint).addEventListener('click', () => {
              input.value = result.suggestion;
              validate();
              $('[data-next]', el).focus();
            });
          } else if (result.disposable) {
            hint.innerHTML = `<div class="hint-card">This looks like a temporary inbox. If it expires,
              you could lose access to your account. You can still continue.</div>`;
          } else {
            hint.innerHTML = '';
          }
          return result;
        };
        input.addEventListener('input', validate);
        input.addEventListener('blur', () => { input.value = input.value.trim(); });
        onSubmit(el, () => {
          showErrors = true;
          const result = validate();
          if (!result.ok) return input.focus();
          input.value = result.value;
          go('confirm');
        });
        if (state.email) validate();
      },
    },

    confirm: {
      html: () => layout('confirm', `
        ${heading('Is this email right?', "We'll send receipts and account updates here.")}
        <p class="address">${esc(state.email)}</p>`, `
        <button class="btn primary" type="button" data-next>Confirm</button>
        <button class="btn" type="button" data-change>Change email</button>`),
      mount(el) {
        $('[data-next]', el).addEventListener('click', () => {
          state.emailConfirmed = state.email;
          go('intro');
        });
        $('[data-change]', el).addEventListener('click', back);
      },
    },

    intro: {
      html: () => layout('intro', `
        <div class="badge">${icon('shield')}</div>
        ${heading('A few questions about you')}
        <ul class="rows">
          ${row('list', '2 short questions', 'Your work, and whether you or someone close to you holds a political position.')}
          ${row('clock', 'About a minute', 'You can go back and change your answers.')}
          ${row('shield', 'Why we ask', 'Anti-money laundering rules require us to know our customers. Your answers help us do that.')}
        </ul>`, '<button class="btn primary" type="button" data-next>Start</button>'),
      mount(el) { $('[data-next]', el).addEventListener('click', () => go('work')); },
    },

    work: {
      html: () => layout('work', `
        ${heading("What's your work situation?")}
        <div class="options">${options(C.workOptions.map((o) => [o, o]), state.work)}</div>`),
      mount(el) {
        onAnswer(el, (value) => { state.work = value; go('pep'); });
      },
    },

    pep: {
      html: () => layout('pep', `
        ${heading('Do you hold a political position?')}
        <button class="text-btn" type="button" data-who>Who is a PEP?</button>
        <div class="options">${options(C.pepOptions, state.pep)}</div>`),
      mount(el) {
        $('[data-who]', el).addEventListener('click', openPepInfo);
        onAnswer(el, (value, button) => {
          if (value === 'No') {
            state.pep = 'No';
            return go('identity');
          }
          openPepCheck(button, {
            yes() { state.pep = 'Yes'; go('identity'); },
            no() { state.pep = 'No'; go('identity'); },
          });
        });
      },
    },

    identity: {
      html: () => {
        if (state.idCheck === 'checking') return layout('identity', checkingView());
        if (state.idCheck === 'verified') {
          return layout('identity', `
            <div class="badge">${icon('check')}</div>
            ${heading('Your ID is verified', "You don't need to do this again.")}`,
          '<button class="btn primary" type="button" data-continue>Continue</button>');
        }
        return layout('identity', `
          <div class="badge">${icon('face')}</div>
          ${heading('Verify your identity', 'You need to do this before your first transfer.')}
          <ul class="rows">
            ${row('id', 'Your ID', 'Have your passport or ID card ready.')}
            ${row('face', 'A selfie', "We'll compare it with the photo on your ID.")}
          </ul>`, `
          <button class="btn primary" type="button" data-next>Verify identity</button>
          <button class="btn" type="button" data-later>Do it later</button>`);
      },
      mount(el) {
        if (state.idCheck === 'checking') return mountChecking(el);
        if (state.idCheck === 'verified') {
          return $('[data-continue]', el).addEventListener('click', () => go('status'));
        }
        $('[data-next]', el).addEventListener('click', () => { startReview(); render('identity'); });
        $('[data-later]', el).addEventListener('click', () => go('status'));
      },
    },

    status: {
      html: () => {
        if (state.idCheck === 'checking') return layout('status', checkingView());
        const extra = state.pep === 'Yes';
        const verified = state.idCheck === 'verified';
        const titles = {
          todo: ['One step left', 'Verify your identity to make your first transfer.'],
          verified: extra
            ? ['Your ID is verified', "We need to review a few more details before your first transfer. We'll tell you what's next."]
            : ["You're ready to send money", 'Your account is set up.'],
        };
        const idRow = {
          todo: ['id', 'Identity', 'Not started', ''],
          verified: ['check', 'Identity', 'Verified', 'done'],
        }[state.idCheck];
        const action = state.idCheck === 'todo'
          ? '<button class="btn primary" type="button" data-next>Verify identity</button>'
          : verified ? '<button class="btn" type="button" data-restart>Restart demo</button>' : '';
        return layout('status', `
          ${verified ? `<div class="badge${state.resultSeen ? '' : ' pop'}">${icon('check')}</div>` : ''}
          ${heading(...titles[state.idCheck])}
          <ul class="rows">
            ${row('check', 'Your details', 'Phone verified, email added', 'done')}
            ${row('check', 'Your answers', 'Completed', 'done')}
            ${row(...idRow)}
            ${extra ? row('clock', 'Extra review', verified ? 'In progress' : 'Starts after your ID check', verified ? 'wait' : '') : ''}
          </ul>`, action);
      },
      mount(el) {
        if (state.idCheck === 'checking') return mountChecking(el);
        if (state.idCheck === 'verified') state.resultSeen = true;
        const next = $('[data-next]', el);
        if (next) next.addEventListener('click', () => { startReview(); render('status'); });
        const again = $('[data-restart]', el);
        if (again) again.addEventListener('click', restart);
      },
    },
  };

  function options(list, selected) {
    return list.map(([value, label]) => `
      <button class="option" type="button" data-value="${esc(value)}" aria-pressed="${value === selected}">
        <span>${esc(label)}</span>${icon(value === selected ? 'check' : 'next')}</button>`).join('');
  }

  function onAnswer(el, choose) {
    $$('.option', el).forEach((button) => {
      button.addEventListener('click', () => choose(button.dataset.value, button));
    });
  }

  function startReview() {
    if (state.idCheck !== 'todo') return;
    state.idCheck = 'checking';
    state.checkStarted = Date.now();
    reviewTimer = setTimeout(() => {
      state.idCheck = 'verified';
      if (current === 'identity') go('status');
      else if (current === 'status') render('status');
    }, CHECK_STEPS.length * CHECK_STEP_MS);
  }

  /* ---------- Texts (simulated) ---------- */
  function sendCode(e164) {
    if (state.codeFor === e164) return true; // the last code still works
    if (state.textsSent >= TEXT_LIMIT) return false;
    state.textsSent += 1;
    state.codeFor = e164;
    state.resendAt = Date.now() + RESEND_SECONDS * 1000;
    return true;
  }

  /* ---------- Bottom sheets ---------- */
  let closeSheet = null;

  function openSheet({ label, html, tall = false, trigger, mount }) {
    if (closeSheet) closeSheet();
    const returnTo = trigger || document.activeElement;
    const layer = document.createElement('div');
    layer.className = 'layer';
    layer.innerHTML = `
      <div class="scrim"></div>
      <div class="sheet ${tall ? 'tall' : ''}" role="dialog" aria-modal="true" aria-label="${esc(label)}">
        <div class="sheet-head"><button class="icon-btn" type="button" data-close aria-label="Close">${icon('close')}</button></div>
        ${html}
      </div>`;
    sheets.append(layer);
    app.inert = true;
    layer.getBoundingClientRect(); // lets the opening transition run
    layer.classList.add('open');

    const close = ({ restoreFocus = true } = {}) => {
      if (closeSheet !== close) return;
      closeSheet = null;
      layer.classList.remove('open');
      layer.inert = true;
      app.inert = false;
      setTimeout(() => layer.remove(), 260);
      if (restoreFocus && returnTo && returnTo.isConnected) returnTo.focus({ preventScroll: true });
    };
    closeSheet = close;
    $('.scrim', layer).addEventListener('click', () => close());
    $('[data-close]', layer).addEventListener('click', () => close());
    mount(layer, close);
    const target = $('h2', layer);
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }

  function openPhoneConfirm(phone, input) {
    openSheet({
      label: 'Check your number',
      trigger: input,
      html: `
        <div class="sheet-body"><h2>Is this number right?</h2>
          <p class="big">${esc(phone.display)}</p><p class="msg" role="status"></p></div>
        <div class="actions">
          <button class="btn primary" type="button" data-send>${state.codeFor === phone.e164 ? 'Enter code' : 'Text me a code'}</button>
          <button class="btn" type="button" data-edit>Change number</button>
        </div>`,
      mount(layer, close) {
        $('[data-edit]', layer).addEventListener('click', () => close());
        $('[data-send]', layer).addEventListener('click', () => {
          if (!sendCode(phone.e164)) {
            setMessage(layer, "You've reached the demo limit of 5 texts. Restart the demo to try again.", true);
            return;
          }
          close({ restoreFocus: false });
          go('code');
        });
      },
    });
  }

  function openCountries(onPick) {
    const plain = (text) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/ł/g, 'l');
    const item = ([iso, english, local]) => `
      <button class="country" type="button" data-iso="${iso}" aria-pressed="${iso === state.iso}">
        <span>${esc(english === local ? english : `${english} | ${local}`)}</span><span>+${L.dialCode(iso)}</span></button>`;

    openSheet({
      label: 'Choose a country code',
      tall: true,
      html: `
        <div class="search"><h2>Country code</h2>
          <div class="control"><input type="text" aria-label="Search by country or code" placeholder="Country or code"
            autocomplete="off" autocorrect="off" spellcheck="false"></div></div>
        <div class="sheet-body" data-list></div>`,
      mount(layer, close) {
        const input = $('input', layer);
        const list = $('[data-list]', layer);
        const paint = () => {
          const query = plain(input.value.trim()).replace(/^(\+|00)/, '');
          if (!query) {
            const popular = C.popularCountries.map((iso) => C.countries.find((c) => c[0] === iso));
            list.innerHTML = `<p class="group">Popular</p>${popular.map(item).join('')}
              <p class="group">All countries in this demo</p>${C.countries.map(item).join('')}`;
            return;
          }
          const found = C.countries
            .filter(([iso, english, local]) => iso.toLowerCase() === query
              || (/^\d+$/.test(query) && L.dialCode(iso).startsWith(query))
              || plain(english).includes(query) || plain(local).includes(query))
            .sort((a, b) => (b[0].toLowerCase() === query) - (a[0].toLowerCase() === query));
          list.innerHTML = found.length ? found.map(item).join('')
            : '<p class="lead" role="status">No matches. Try the country name or dialling code.</p>';
        };
        input.addEventListener('input', paint);
        list.addEventListener('click', (e) => {
          const button = e.target.closest('[data-iso]');
          if (!button) return;
          close();
          onPick(button.dataset.iso);
        });
        paint();
      },
    });
  }

  function openPepInfo() {
    openSheet({
      label: 'Who is a PEP?',
      html: `
        <div class="sheet-body"><h2>Who is a PEP?</h2>
          <p class="lead">PEP stands for politically exposed person. It means someone in a prominent public role, for example:</p>
          <ul class="plain">
            <li>heads of state, heads of government and ministers</li>
            <li>members of parliament</li>
            <li>senior judges</li>
            <li>ambassadors and high-ranking military officers</li>
            <li>senior leaders of state-owned companies</li>
          </ul>
          <p class="lead">It also includes their family members and close associates.</p></div>
        <div class="actions"><button class="btn primary" type="button" data-ok>Got it</button></div>`,
      mount(layer, close) { $('[data-ok]', layer).addEventListener('click', () => close()); },
    });
  }

  function openPepCheck(trigger, { yes, no }) {
    openSheet({
      label: 'Check your answer',
      trigger,
      html: `
        <div class="sheet-body"><h2>In the last 2 years, have you been a president, a minister or held a similar role?</h2></div>
        <div class="actions">
          <button class="btn primary" type="button" data-no>No, I haven't</button>
          <button class="btn" type="button" data-yes>Yes, I have</button>
        </div>`,
      mount(layer, close) {
        $('[data-no]', layer).addEventListener('click', () => { close({ restoreFocus: false }); no(); });
        $('[data-yes]', layer).addEventListener('click', () => { close({ restoreFocus: false }); yes(); });
      },
    });
  }

  /* ---------- Navigation ---------- */
  function previous(id) {
    if (id === 'email') return 'phone'; // the code step is done by then
    return ORDER[ORDER.indexOf(id) - 1];
  }

  function go(id, { replace = false } = {}) {
    const from = replace ? previous(id) : current;
    history[replace ? 'replaceState' : 'pushState']({ from }, '', `#${id}`);
    render(id);
  }

  function back() {
    const target = previous(current);
    if (!target) return;
    if (history.state && history.state.from === target) {
      history.back();
    } else {
      history.replaceState({}, '', `#${target}`);
      render(target);
    }
  }

  /* Fills in sample contact details for any earlier step that isn't done yet.
     Work and PEP stay empty, so no answer looks chosen unless the customer chose it. */
  function prepare(id) {
    const at = ORDER.indexOf(id);
    const past = (step) => at > ORDER.indexOf(step);
    if (past('dob') && L.checkDob(state.dob).status !== 'ok') {
      state.dob = Object.assign(L.emptyDob(), { digits: C.sample.dob });
    }
    if (past('phone') && !phoneCheck().ok) {
      state.iso = C.sample.iso;
      state.phone = C.sample.phone;
    }
    if (id === 'code' && state.codeFor !== phoneCheck().e164 && !sendCode(phoneCheck().e164)) {
      state.codeFor = phoneCheck().e164; // jumping here past the limit doesn't count as a text
    }
    if (past('code')) state.verifiedPhone = phoneCheck().e164;
    if (past('email') && !L.checkEmail(state.email).ok) state.email = C.sample.email;
    if (past('confirm')) state.emailConfirmed = state.email;
  }

  function render(id) {
    const before = ORDER.indexOf(current);
    const changed = id !== current;
    cleanups.forEach((fn) => fn());
    cleanups = [];
    if (closeSheet) closeSheet({ restoreFocus: false });

    current = id;
    const el = document.createElement('div');
    el.className = `screen screen-${id}`; // prefixed, so a step name never matches another style
    if (changed && before !== -1) {
      el.classList.add('enter');
      if (ORDER.indexOf(id) < before) el.classList.add('back');
    }
    el.innerHTML = screens[id].html();
    app.replaceChildren(el);
    const backButton = $('[data-back]', el);
    if (backButton) backButton.addEventListener('click', back);
    screens[id].mount(el);

    if (before !== -1) {
      // On touch screens, don't open the keyboard before the customer can read the question.
      const input = finePointer.matches ? $('.content input', el) : null;
      const target = input || $('h1', el);
      if (!notes.contains(document.activeElement)) target.focus({ preventScroll: true });
    }
    if (changed) renderNotes();
  }

  function restart() {
    clearTimeout(reviewTimer);
    state = freshState();
    toggleNotes(false);
    history.pushState({}, '', '#welcome');
    render('welcome');
  }

  function route() {
    const id = location.hash.slice(1);
    const target = screens[id] ? id : 'welcome';
    if (target === current) return;
    prepare(target);
    render(target);
  }

  /* ---------- Notes ---------- */
  function renderNotes() {
    const n = C.notes[current];
    const list = (items) => `<ul>${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
    const part = (cls, title, items) =>
      (items ? `<section class="${cls}"><h3>${esc(title)}</h3>${list(items)}</section>` : '');
    $('#notes-body').innerHTML = `
      <h2>${esc(n.name)}</h2>
      ${part('now', 'Current flow', n.now)}
      ${part('changed', n.changedTitle || 'What changed', n.changed)}
      ${part('look', n.lookTitle || 'Try this and notice', n.look)}
      ${n.check ? `<section><h3>Idea to test</h3><p>${esc(n.check)}</p></section>` : ''}
      ${n.review ? `<section class="review-cta"><h3>${esc(n.review)}</h3>
        <a class="btn primary" href="review.html">See my notes on the first transfer and ID check</a></section>` : ''}`;
    $('#notes-body').scrollTop = 0;
    $('#jump').value = current;
    $('#notes-step').textContent = `${ORDER.indexOf(current) + 1} of ${ORDER.length}`;
  }

  function toggleNotes(open) {
    const wasOpen = document.body.classList.contains('notes-open');
    document.body.classList.toggle('notes-open', open);
    $('#notes-toggle').setAttribute('aria-expanded', String(open));
    const modal = open && !desktop.matches;
    $('.phone').inert = modal;
    $('#notes-toggle').inert = modal;
    if (modal) $('#notes-close').focus({ preventScroll: true });
    else if (wasOpen && !desktop.matches) $('#notes-toggle').focus({ preventScroll: true });
  }

  $('#jump').innerHTML = ORDER.map((id, i) =>
    `<option value="${id}">${i + 1}. ${esc(C.notes[id].name)}</option>`).join('');
  $('#jump').addEventListener('change', (e) => {
    prepare(e.target.value);
    go(e.target.value);
  });
  $('#restart').addEventListener('click', restart);
  $('#notes-toggle').addEventListener('click', () => toggleNotes(true));
  $('#notes-close').addEventListener('click', () => toggleNotes(false));
  $('#notes-scrim').addEventListener('click', () => toggleNotes(false));
  desktop.addEventListener('change', () => toggleNotes(false));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (document.body.classList.contains('notes-open')) toggleNotes(false);
    else if (closeSheet) closeSheet();
  });

  /* Keeps the main button above the on-screen keyboard. */
  const viewport = window.visualViewport;
  if (viewport) {
    const fit = () => {
      const zoomed = viewport.scale > 1.01;
      const typing = !zoomed && !desktop.matches && window.innerHeight - viewport.height > 150;
      document.documentElement.style.setProperty('--app-h', typing ? `${viewport.height}px` : '100dvh');
      document.documentElement.classList.toggle('typing', typing);
      if (typing) window.scrollTo(0, 0);
    };
    viewport.addEventListener('resize', fit);
    fit();
  }

  /* A refresh starts over. Opening a link to a step still goes to that step. */
  const [navigation] = performance.getEntriesByType('navigation');
  if (navigation && navigation.type === 'reload') history.replaceState({}, '', '#welcome');

  window.addEventListener('popstate', route);
  route();
})();
