// Sets the password of the root admin account of the demo.
//   node scripts/set-admin-password.mjs --generate     makes a strong password and prints it once
//   node scripts/set-admin-password.mjs "my password"   uses the password you give (at least 12 characters)
// Only a salted PBKDF2-SHA256 hash is written, to src/admin-secret.js. The password itself is never stored.
// Delete src/admin-secret.js to go back to the demo password.
import { pbkdf2Sync, randomBytes, randomInt } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ITERATIONS = 210000;
const arg = process.argv[2];
if (!arg) { console.error('Usage: node scripts/set-admin-password.mjs --generate | "<password, at least 12 characters>"'); process.exit(1); }
const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const generated = arg === '--generate';
const password = generated ? Array.from({ length: 20 }, () => alphabet[randomInt(alphabet.length)]).join('') : arg;
if (password.length < 12) { console.error('The password needs at least 12 characters.'); process.exit(1); }
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256').toString('hex');
const file = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'admin-secret.js');
writeFileSync(file, `/* Salted PBKDF2-SHA256 hash of the demo admin password. It cannot be turned back into the password.\n   Made by scripts/set-admin-password.mjs, delete this file to go back to the demo password. */\nwindow.ICanAdminSecret = { salt: '${salt.toString('hex')}', iterations: ${ITERATIONS}, hash: '${hash}' };\n`);
console.log('Wrote src/admin-secret.js');
if (generated) console.log('Admin password (shown once): ' + password);
