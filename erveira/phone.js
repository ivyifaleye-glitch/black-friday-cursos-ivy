(function (root) {
  function normalizeRegistrationPhone(value) {
    const raw = String(value || '').trim();
    if (!raw || !/^(?:\+|00)?[\d\s().-]+$/.test(raw)) return '';
    let digits = raw.replace(/\D/g, '');
    if (raw.startsWith('00')) digits = digits.slice(2);
    if (raw.startsWith('+') || raw.startsWith('00')) {
      return /^[1-9]\d{6,14}$/.test(digits) ? '+' + digits : '';
    }
    if (/^55[1-9]\d{9,10}$/.test(digits)) return '+' + digits;
    return /^[1-9]\d{9,10}$/.test(digits) ? '+55' + digits : '';
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { normalizeRegistrationPhone };
  else root.normalizeRegistrationPhone = normalizeRegistrationPhone;
})(typeof window !== 'undefined' ? window : globalThis);
