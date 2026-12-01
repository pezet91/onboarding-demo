/* Input rules for the sign-up demo. No DOM here, so they can be tested in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./vendor/libphonenumber-max.js'));
  } else {
    root.Logic = factory(root.libphonenumber);
  }
})(typeof self !== 'undefined' ? self : this, function (lib) {
  'use strict';

  /* ---------- Date of birth ---------- */

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  const MIN_AGE = 18;
  const MAX_AGE = 120;

  const emptyDob = () => ({ digits: '', autoDay: false, autoMonth: false, free: null });

  /* `free` holds the raw text while someone edits the middle of the date. */
  function formatDob(s) {
    if (s.free !== null) return s.free;
    const d = s.digits;
    if (d.length < 2) return d;
    if (d.length < 4) return d.slice(0, 2) + '.' + d.slice(2);
    return d.slice(0, 2) + '.' + d.slice(2, 4) + '.' + d.slice(4);
  }

  function pushDigit(s, ch) {
    const d = s.digits;
    const add = (text, flags) => ({ state: Object.assign({}, s, { digits: d + text }, flags) });
    const reject = (hint) => ({ state: s, hint });

    switch (d.length) {
      case 0:
        return ch > '3' ? add('0' + ch, { autoDay: true }) : add(ch, { autoDay: false });
      case 1: {
        const day = Number(d + ch);
        if (day < 1 || day > 31) return reject(`There's no day ${d + ch}.`);
        return add(ch);
      }
      case 2:
        return ch > '1' ? add('0' + ch, { autoMonth: true }) : add(ch, { autoMonth: false });
      case 3: {
        const month = Number(d[2] + ch);
        if (month < 1 || month > 12) return reject(`There's no month ${d[2] + ch}.`);
        return add(ch);
      }
      case 4:
        return ch === '1' || ch === '2' ? add(ch) : reject('The year starts with 19 or 20.');
      case 5:
        return (d[4] === '1' && ch === '9') || (d[4] === '2' && ch === '0')
          ? add(ch) : reject('The year starts with 19 or 20.');
      case 6:
      case 7:
        return add(ch);
      default:
        return { state: s };
    }
  }

  /* A typed separator finishes a one-digit day or month: "1." becomes "01." */
  function pushSeparator(s) {
    const d = s.digits;
    if (d.length === 1 && d !== '0') {
      return Object.assign({}, s, { digits: '0' + d, autoDay: true });
    }
    if (d.length === 3 && d[2] !== '0') {
      return Object.assign({}, s, { digits: d.slice(0, 2) + '0' + d[2], autoMonth: true });
    }
    return s;
  }

  function appendText(s, text) {
    let state = s;
    for (const ch of text) {
      if (/\d/.test(ch)) {
        const r = pushDigit(state, ch);
        state = r.state;
        if (r.hint) return { state, hint: r.hint };
      } else if (/[.,/\-\s]/.test(ch)) {
        state = pushSeparator(state);
      }
    }
    return { state, hint: '' };
  }

  function deleteTo(prev, raw) {
    let digits = raw.replace(/\D/g, '');
    if (digits === prev.digits) digits = digits.slice(0, -1); // only the dot was removed
    if (digits.length === 1 && prev.autoDay) digits = '';
    if (digits.length === 3 && prev.autoMonth) digits = digits.slice(0, 2);
    return {
      digits,
      autoDay: prev.autoDay && digits.length >= 2,
      autoMonth: prev.autoMonth && digits.length >= 4,
      free: null,
    };
  }

  function applyDobInput(prev, raw) {
    if (raw === '') return { state: emptyDob(), hint: '' };

    const iso = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/); // browser autofill
    if (iso) return appendText(emptyDob(), iso[3] + iso[2] + iso[1]);

    const prevText = formatDob(prev);
    if (prev.free === null) {
      if (raw === prevText) return { state: prev, hint: '' };
      if (raw.startsWith(prevText)) return appendText(prev, raw.slice(prevText.length));
      if (prevText.startsWith(raw)) return { state: deleteTo(prev, raw), hint: '' };
    }

    const text = raw.replace(/[,/\-\s]/g, '.').replace(/[^\d.]/g, '').slice(0, 10);
    if (text === '') return { state: emptyDob(), hint: '' };
    if (/^(\d|\d{2}\.\d?|\d{2}\.\d{2}\.\d{0,4})$/.test(text)) {
      return { state: Object.assign(emptyDob(), { digits: text.replace(/\D/g, '') }), hint: '' };
    }
    return { state: Object.assign(emptyDob(), { free: text }), hint: '' };
  }

  const daysInMonth = (month, year) => new Date(Date.UTC(year, month, 0)).getUTCDate();

  /* status: empty | incomplete | invalid | ok */
  function checkDob(s, today = new Date()) {
    const invalid = (message) => ({ status: 'invalid', message });
    if (s.free !== null) {
      return { status: 'incomplete', message: 'Enter the full date: day, month and year.' };
    }
    const d = s.digits;
    if (!d) return { status: 'empty', message: 'Enter your date of birth.' };

    const day = Number(d.slice(0, 2));
    const month = Number(d.slice(2, 4));
    if (d.length >= 2 && (day < 1 || day > 31)) return invalid(`There's no day ${d.slice(0, 2)}.`);
    if (d.length >= 4) {
      if (month < 1 || month > 12) return invalid(`There's no month ${d.slice(2, 4)}.`);
      const most = daysInMonth(month, 2000); // leap year until we know the real one
      if (day > most) {
        return invalid(month === 2
          ? 'February never has more than 29 days.'
          : `${MONTHS[month - 1]} has ${most} days.`);
      }
    }
    if (d.length < 8) {
      return { status: 'incomplete', message: 'Enter the full date: day, month and year.' };
    }

    const year = Number(d.slice(4));
    if (year < 1000) return invalid('Check the year.');
    if (day > daysInMonth(month, year)) return invalid(`February ${year} has 28 days.`);

    const now = [today.getFullYear(), today.getMonth() + 1, today.getDate()];
    const beforeBirthday = now[1] < month || (now[1] === month && now[2] < day);
    const age = now[0] - year - (beforeBirthday ? 1 : 0);
    if (age < 0) return invalid('This date is in the future. Check the year.');
    if (age > MAX_AGE) return invalid('Check the year.');
    if (age < MIN_AGE) return invalid(`You need to be at least ${MIN_AGE} to open an account.`);
    return { status: 'ok', message: '' };
  }

  /* ---------- Phone ---------- */

  const dialCode = (iso) => lib.getCountryCallingCode(iso);

  /* Splits a pasted "+44 7..." into a country from our list and a national number. */
  function readInternational(text, isoList) {
    if (!/^\s*(\+|00)/.test(text)) return null;
    const normalised = text.trim().replace(/^00/, '+');
    const typed = new lib.AsYouType();
    typed.input(normalised);
    const code = typed.getCallingCode();
    if (!code) return null;
    const found = typed.getCountry();
    const iso = isoList.includes(found) ? found : isoList.find((c) => dialCode(c) === code);
    if (!iso) return null;
    const national = normalised.replace(/\D/g, '').slice(code.length);
    return { iso, national };
  }

  const formatPhone = (text, iso) => new lib.AsYouType(iso).input(text.replace(/\D/g, ''));

  /* Mobile lengths only. The general list for Poland also allows 10 digits. */
  function mobileLengths(iso) {
    const meta = new lib.Metadata();
    meta.selectNumberingPlan(iso);
    const mobile = meta.numberingPlan.type('MOBILE');
    return (mobile || meta.numberingPlan).possibleLengths();
  }

  function checkPhone(text, iso, countryName) {
    const fail = (message) => ({ ok: false, message });
    const digits = text.replace(/\D/g, '');
    if (!digits) return fail('Enter your mobile number.');

    const phone = lib.parsePhoneNumberFromString(digits, iso);
    if (!phone || phone.countryCallingCode !== dialCode(iso) || !phone.isValid()) {
      const length = phone ? phone.nationalNumber.length : digits.length;
      const allowed = mobileLengths(iso);
      if (length < Math.min(...allowed)) return fail(`This number is too short for ${countryName}.`);
      if (length > Math.max(...allowed)) return fail(`This number is too long for ${countryName}.`);
      return fail(`This isn't a valid number for ${countryName}. Check the digits.`);
    }
    if (!['MOBILE', 'FIXED_LINE_OR_MOBILE'].includes(phone.getType())) {
      return fail('We need a mobile number, so we can text you a code.');
    }
    return { ok: true, message: '', e164: phone.number, display: phone.formatInternational() };
  }

  /* ---------- Email ---------- */

  const POPULAR = ['gmail.com', 'outlook.com', 'hotmail.com', 'yahoo.com', 'icloud.com',
    'proton.me', 'protonmail.com', 'interia.pl'];
  /* Real providers that are one letter away from a popular one. */
  const LOOKALIKES = ['mail.com', 'email.com', 'ymail.com', 'interia.eu'];
  /* A short sample. A live product would use a maintained list. */
  const DISPOSABLE = ['yopmail', 'mailinator', 'guerrillamail', '10minutemail', 'tempmail', 'temp-mail'];

  /* True when one edit (add, drop, change or swap letters) turns a into b. */
  function isOneEditAway(a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i += 1;
    if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
    if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }

  function checkEmail(raw) {
    const result = { ok: false, value: raw.trim(), message: '', suggestion: '', disposable: false };
    const fail = (message) => Object.assign(result, { message });
    const value = result.value;

    if (!value) return fail('Enter your email address.');
    if (/\s/.test(value)) return fail("There's a space inside the address. Remove it to continue.");
    const parts = value.split('@');
    if (parts.length === 1) return fail('The @ sign is missing.');
    if (parts.length > 2) return fail('Use only one @ sign.');
    const local = parts[0];
    const domain = parts[1].toLowerCase();
    if (!local) return fail('Add the part before the @ sign.');
    if (!domain) return fail('Add the part after the @ sign, for example gmail.com.');
    if (!/\.[a-z]{2,}$/.test(domain)) return fail('The ending is missing, for example .com.');
    if (/\.\./.test(value) || /^\.|\.$/.test(local)
      || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(domain)) {
      return fail('Check the address. Something looks out of place.');
    }

    result.ok = true;
    result.value = `${local}@${domain}`;
    result.disposable = domain.split('.').some((label) => DISPOSABLE.includes(label));
    if (!result.disposable && !POPULAR.includes(domain) && !LOOKALIKES.includes(domain)) {
      const match = POPULAR.find((p) => isOneEditAway(domain, p));
      if (match) result.suggestion = `${local}@${match}`;
    }
    return result;
  }

  return {
    emptyDob, formatDob, applyDobInput, checkDob,
    dialCode, readInternational, formatPhone, checkPhone,
    checkEmail,
  };
});
