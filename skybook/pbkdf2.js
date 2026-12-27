// PBKDF2 with SHA-256, one 32-byte block: the browser build of Python leaves it out of hashlib.
const K = new Int32Array(64);
const START = new Int32Array(8);
for (let n = 2, found = 0; found < 64; n++) {
  let prime = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
  if (!prime) continue;
  const bits = (root) => ((root - Math.floor(root)) * 2 ** 32) | 0;
  if (found < 8) START[found] = bits(Math.sqrt(n));
  K[found++] = bits(Math.cbrt(n));
}
const W = new Int32Array(64);

// Mixes the 16 words at the start of W into the state.
function mix(state) {
  for (let i = 16; i < 64; i++) {
    const x = W[i - 15];
    const y = W[i - 2];
    const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
    const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = state[0];
  let b = state[1];
  let c = state[2];
  let d = state[3];
  let e = state[4];
  let f = state[5];
  let g = state[6];
  let h = state[7];
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g;
    g = f;
    f = e;
    e = (d + t1) | 0;
    d = c;
    c = b;
    b = a;
    a = (t1 + t2) | 0;
  }
  state[0] += a;
  state[1] += b;
  state[2] += c;
  state[3] += d;
  state[4] += e;
  state[5] += f;
  state[6] += g;
  state[7] += h;
}

// Hashes bytes that follow `before` bytes already mixed into the state.
function finish(state, bytes, before) {
  const size = Math.ceil((bytes.length + 9) / 64) * 64;
  const view = new DataView(new ArrayBuffer(size));
  bytes.forEach((byte, i) => view.setUint8(i, byte));
  view.setUint8(bytes.length, 0x80);
  view.setUint32(size - 4, (before + bytes.length) * 8);
  for (let at = 0; at < size; at += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getInt32(at + i * 4);
    mix(state);
  }
  return state;
}

const toBytes = (words) => {
  const view = new DataView(new ArrayBuffer(32));
  words.forEach((word, i) => view.setInt32(i * 4, word));
  return new Uint8Array(view.buffer);
};

export function pbkdf2(password, salt, rounds) {
  const key = password.length > 64 ? toBytes(finish(START.slice(), password, 0)) : password;
  const keyed = (pad) => {
    const state = START.slice();
    for (let i = 0; i < 16; i++) {
      W[i] = 0;
      for (let j = 0; j < 4; j++) W[i] = (W[i] << 8) | ((key[i * 4 + j] ?? 0) ^ pad);
    }
    mix(state);
    return state;
  };
  const inner = keyed(0x36);
  const outer = keyed(0x5c);
  const state = finish(inner.slice(), new Uint8Array([...salt, 0, 0, 0, 1]), 64);
  const result = new Int32Array(8);
  const hashState = (from) => {
    for (let i = 0; i < 8; i++) W[i] = state[i];
    W[8] = 0x80000000;
    for (let i = 9; i < 15; i++) W[i] = 0;
    W[15] = 768; // bits: one block of key and 32 bytes
    state.set(from);
    mix(state);
  };
  hashState(outer);
  result.set(state);
  for (let round = 1; round < rounds; round++) {
    hashState(inner);
    hashState(outer);
    for (let i = 0; i < 8; i++) result[i] ^= state[i];
  }
  return toBytes(result);
}
