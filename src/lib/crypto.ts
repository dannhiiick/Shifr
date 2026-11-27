// CipherNote Crypto Library - Browser-side AES encryption via Web Crypto API

export type AlgorithmId = 'aes-gcm' | 'aes-cbc' | 'aes-ctr' | 'aes-gcm-128' | 'aes-cbc-128' | 'chacha20' | 'xchacha20';

export interface AlgorithmConfig {
  id: AlgorithmId;
  name: string;
  marker: string;
  keyLength: number;
  ivLength: number;
  usesAad: boolean;
  isNoble: boolean;
}

export const ALGORITHMS: Record<AlgorithmId, AlgorithmConfig> = {
  'aes-gcm':     { id: 'aes-gcm',     name: 'AES-256-GCM',            marker: 'CN1',  keyLength: 256, ivLength: 12, usesAad: true,  isNoble: false },
  'aes-cbc':     { id: 'aes-cbc',     name: 'AES-256-CBC',            marker: 'CN2',  keyLength: 256, ivLength: 16, usesAad: false, isNoble: false },
  'aes-ctr':     { id: 'aes-ctr',     name: 'AES-256-CTR',            marker: 'CN3',  keyLength: 256, ivLength: 16, usesAad: false, isNoble: false },
  'aes-gcm-128': { id: 'aes-gcm-128', name: 'AES-128-GCM',            marker: 'CN5',  keyLength: 128, ivLength: 12, usesAad: true,  isNoble: false },
  'aes-cbc-128': { id: 'aes-cbc-128', name: 'AES-128-CBC',            marker: 'CN7',  keyLength: 128, ivLength: 16, usesAad: false, isNoble: false },
  'chacha20':    { id: 'chacha20',    name: 'ChaCha20-Poly1305',       marker: 'CN10', keyLength: 256, ivLength: 12, usesAad: true,  isNoble: true },
  'xchacha20':   { id: 'xchacha20',   name: 'XChaCha20-Poly1305',      marker: 'CN11', keyLength: 256, ivLength: 24, usesAad: true,  isNoble: true },
};

function getAlgoByMarker(marker: string): AlgorithmConfig | null {
  for (const cfg of Object.values(ALGORITHMS)) {
    if (cfg.marker === marker) return cfg;
  }
  return null;
}

// PBKDF2 key derivation
async function deriveKey(password: string, salt: Uint8Array, config: AlgorithmConfig): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  
  const algoName = config.id.startsWith('aes') ? config.id.toUpperCase().replace('-', '-') as AesKeyAlgorithm : 'AES-GCM';
  const derivedKeyAlgo: AesKeyAlgorithm | HmacImportParams = config.isNoble
    ? { name: 'AES-GCM', length: 256 } // We derive raw bits for noble
    : { name: algoName, length: config.keyLength };

  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    derivedKeyAlgo as AesKeyAlgorithm,
    false,
    ['encrypt', 'decrypt']
  );
}

async function deriveRawKey(password: string, salt: Uint8Array): Promise<ArrayBuffer> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Noble ciphers dynamic import
async function nobleEncrypt(plaintext: string, rawKey: Uint8Array, nonce: Uint8Array, config: AlgorithmConfig): Promise<Uint8Array> {
  const mod = await import('https://esm.sh/@noble/ciphers@1.1.0/chacha');
  const aad = new TextEncoder().encode('CipherNote');
  if (config.id === 'chacha20') {
    const cipher = mod.chacha20poly1305(rawKey, nonce, aad);
    return cipher.encrypt(new TextEncoder().encode(plaintext));
  } else {
    const cipher = mod.xchacha20poly1305(rawKey, nonce, aad);
    return cipher.encrypt(new TextEncoder().encode(plaintext));
  }
}

async function nobleDecrypt(ciphertext: Uint8Array, rawKey: Uint8Array, nonce: Uint8Array, config: AlgorithmConfig): Promise<Uint8Array> {
  const mod = await import('https://esm.sh/@noble/ciphers@1.1.0/chacha');
  const aad = new TextEncoder().encode('CipherNote');
  if (config.id === 'chacha20') {
    const cipher = mod.chacha20poly1305(rawKey, nonce, aad);
    return cipher.decrypt(ciphertext);
  } else {
    const cipher = mod.xchacha20poly1305(rawKey, nonce, aad);
    return cipher.decrypt(ciphertext);
  }
}

// Main encrypt function
export async function encrypt(text: string, password: string, algorithm: AlgorithmId = 'aes-gcm'): Promise<string> {
  const config = ALGORITHMS[algorithm];
  if (!config) throw new Error('Неизвестный алгоритм: ' + algorithm);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(config.ivLength));
  const aad = new TextEncoder().encode('CipherNote');
  const enc = new TextEncoder();

  if (config.isNoble) {
    const rawKey = new Uint8Array(await deriveRawKey(password, salt));
    const encrypted = await nobleEncrypt(text, rawKey, iv, config);
    return `${config.marker}.${bytesToHex(salt)}.${bytesToHex(iv)}.${bytesToHex(encrypted)}`;
  }

  const key = await deriveKey(password, salt, config);

  let encrypted: ArrayBuffer;
  if (config.id === 'aes-gcm' || config.id === 'aes-gcm-128') {
    encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, enc.encode(text));
  } else if (config.id === 'aes-cbc' || config.id === 'aes-cbc-128') {
    encrypted = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, enc.encode(text));
  } else if (config.id === 'aes-ctr') {
    encrypted = await crypto.subtle.encrypt({ name: 'AES-CTR', counter: iv, length: 64 }, key, enc.encode(text));
  } else {
    throw new Error('Алгоритм не поддерживается: ' + algorithm);
  }

  return `${config.marker}.${bytesToHex(salt)}.${bytesToHex(iv)}.${bytesToHex(new Uint8Array(encrypted))}`;
}

// Main decrypt function
export async function decrypt(cipher: string, password: string): Promise<string> {
  const parts = cipher.split('.');
  if (parts.length !== 4) throw new Error('Неверный формат зашифрованных данных');

  const [marker, saltHex, ivHex, ciphertextHex] = parts;
  const config = getAlgoByMarker(marker);
  if (!config) throw new Error('Неизвестный маркер алгоритма: ' + marker);

  const salt = hexToBytes(saltHex);
  const iv = hexToBytes(ivHex);
  const ciphertext = hexToBytes(ciphertextHex);
  const aad = new TextEncoder().encode('CipherNote');

  if (config.isNoble) {
    const rawKey = new Uint8Array(await deriveRawKey(password, salt));
    const decrypted = await nobleDecrypt(ciphertext, rawKey, iv, config);
    return new TextDecoder().decode(decrypted);
  }

  const key = await deriveKey(password, salt, config);

  let decrypted: ArrayBuffer;
  if (config.id === 'aes-gcm' || config.id === 'aes-gcm-128') {
    decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, ciphertext);
  } else if (config.id === 'aes-cbc' || config.id === 'aes-cbc-128') {
    decrypted = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, ciphertext);
  } else if (config.id === 'aes-ctr') {
    decrypted = await crypto.subtle.decrypt({ name: 'AES-CTR', counter: iv, length: 64 }, key, ciphertext);
  } else {
    throw new Error('Алгоритм не поддерживается');
  }

  return new TextDecoder().decode(decrypted);
}

// Password strength checker
export function checkPasswordStrength(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(4, score);
}
