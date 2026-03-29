import { pbkdf2Async } from '@noble/hashes/pbkdf2'
import { sha256 } from '@noble/hashes/sha2'
import nacl from 'tweetnacl'

function hexEncode(buf: Uint8Array): string {
  return Array.from(buf).map(b => b.toString(16).padStart(2, '0')).join('')
}

function hexDecode(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    arr[i / 2] = parseInt(hex.slice(i, i + 2), 16)
  }
  return arr
}

async function deriveKey(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const enc = new TextEncoder()
  return pbkdf2Async(sha256, enc.encode(password), salt, { c: 100_000, dkLen: 32 })
}

export async function encrypt(plaintext: string, password: string): Promise<{ salt: string; iv: string; ciphertext: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const nonce = crypto.getRandomValues(new Uint8Array(nacl.secretbox.nonceLength))
  const key = await deriveKey(password, salt)
  const box = nacl.secretbox(new TextEncoder().encode(plaintext), nonce, key)
  return {
    salt: hexEncode(salt),
    iv: hexEncode(nonce),
    ciphertext: hexEncode(box),
  }
}

export async function decrypt(salt: string, iv: string, ciphertext: string, password: string): Promise<string> {
  const key = await deriveKey(password, hexDecode(salt))
  const opened = nacl.secretbox.open(hexDecode(ciphertext), hexDecode(iv), key)
  if (!opened) throw new Error('Decryption failed')
  return new TextDecoder().decode(opened)
}
