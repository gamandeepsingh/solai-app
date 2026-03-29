import * as bip39 from 'bip39'
import { pbkdf2Async } from '@noble/hashes/pbkdf2'
import { sha512 } from '@noble/hashes/sha2'
import { hmac } from '@noble/hashes/hmac'
import nacl from 'tweetnacl'
import bs58 from 'bs58'
import { encrypt, decrypt } from './crypto'
import type { EncryptedKeystore } from '../types/wallet'

const SLIP10_SEED = new TextEncoder().encode('ed25519 seed')
const DERIVATION_INDICES = [0x8000002c, 0x800001f5, 0x80000000, 0x80000000]

export function generateMnemonic(): string {
  return bip39.generateMnemonic(128)
}

export function validateMnemonic(mnemonic: string): boolean {
  return bip39.validateMnemonic(mnemonic)
}

export async function mnemonicToKeypair(mnemonic: string): Promise<nacl.SignKeyPair> {
  const enc = new TextEncoder()
  const seed = await pbkdf2Async(
    sha512,
    enc.encode(mnemonic.normalize('NFKD')),
    enc.encode('mnemonic'.normalize('NFKD')),
    { c: 2048, dkLen: 64 }
  )

  const master = hmac(sha512, SLIP10_SEED, seed)
  let key = master.slice(0, 32)
  let chainCode = master.slice(32)

  for (const index of DERIVATION_INDICES) {
    const indexBuf = new Uint8Array(4)
    new DataView(indexBuf.buffer).setUint32(0, index, false)
    const data = new Uint8Array(37)
    data[0] = 0
    data.set(key, 1)
    data.set(indexBuf, 33)
    const child = hmac(sha512, chainCode, data)
    key = child.slice(0, 32)
    chainCode = child.slice(32)
  }

  return nacl.sign.keyPair.fromSeed(key)
}

export async function createKeystore(mnemonic: string, password: string): Promise<EncryptedKeystore> {
  const keypair = await mnemonicToKeypair(mnemonic)
  const { salt, iv, ciphertext } = await encrypt(mnemonic, password)
  return {
    version: 1,
    salt,
    iv,
    ciphertext,
    publicKey: bs58.encode(keypair.publicKey),
  }
}

export async function getMnemonicFromKeystore(keystore: EncryptedKeystore, password: string): Promise<string> {
  try {
    return await decrypt(keystore.salt, keystore.iv, keystore.ciphertext, password)
  } catch {
    throw new Error('Incorrect password')
  }
}

export async function unlockKeystore(keystore: EncryptedKeystore, password: string): Promise<nacl.SignKeyPair> {
  const mnemonic = await getMnemonicFromKeystore(keystore, password)
  return mnemonicToKeypair(mnemonic)
}

export function signMessage(message: Uint8Array, secretKey: Uint8Array): Uint8Array {
  return nacl.sign.detached(message, secretKey)
}

export function verifyMessage(message: Uint8Array, signature: Uint8Array, publicKey: Uint8Array): boolean {
  return nacl.sign.detached.verify(message, signature, publicKey)
}
