const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const MAX_ATTEMPTS = 50;

export function generatePatientId(existingIds = []) {
  const existing = new Set(existingIds.map(id => id.toUpperCase()));
  const cryptoApi = globalThis.crypto;

  if (!cryptoApi?.getRandomValues) {
    throw new Error('Secure random ID generation is unavailable in this browser.');
  }

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const bytes = cryptoApi.getRandomValues(new Uint8Array(6));
    const id = Array.from(bytes, (byte, index) => (
      index < 3
        ? LETTERS[byte % LETTERS.length]
        : DIGITS[byte % DIGITS.length]
    )).join('');

    if (!existing.has(id)) return id;
  }

  throw new Error('Could not generate an unused patient ID. Please try again.');
}
