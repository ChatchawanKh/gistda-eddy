// ENFORCE_EMAIL_DOMAIN=true -> รับเฉพาะ @ALLOWED_EMAIL_DOMAIN (ปัจจุบัน false = รับทุกโดเมน)
export function isAllowedEmail(email) {
  const enforce = String(process.env.ENFORCE_EMAIL_DOMAIN).toLowerCase() === 'true';
  if (!enforce) return true;

  const allowedDomain = (process.env.ALLOWED_EMAIL_DOMAIN || 'gistda.or.th').toLowerCase();
  const domain = String(email).split('@')[1]?.toLowerCase();
  return domain === allowedDomain;
}
