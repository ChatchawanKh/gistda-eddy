import bcrypt from "bcrypt";
import { fileURLToPath } from "url";

// policy เดียวกับ frontend
import { validatePassword } from "./validatePassword.js";
export { validatePassword };

const SALT_ROUNDS = 12;

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export async function comparePassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

// CLI: node server/auth/utils/password.js "<password>" -> พิมพ์ bcrypt hash
const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const plain = process.argv[2];

  if (!plain) {
    console.log('Usage: node password.js "<your-password>"');
    process.exit(1);
  }

  const errors = validatePassword(plain);

  if (errors.length > 0) {
    console.error("Password validation failed:");
    errors.forEach((err) => {
      console.error("-", err);
    });
    process.exit(1);
  }

  hashPassword(plain).then((hash) => {
    console.log("Bcrypt hash:\n", hash);
  });
}