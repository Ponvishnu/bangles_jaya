export async function register() {
  if (process.env.NODE_ENV === 'production') {
    const session = process.env.SESSION_SECRET || '';
    const admin = process.env.ADMIN_PASSWORD || '';
    if (session.length < 32 || /change-this|replace-with|example|development/i.test(session)) throw new Error('Production startup blocked: SESSION_SECRET must be a unique random value of at least 32 characters.');
    if (admin.length < 14 || /change-this|password|secret|example/i.test(admin)) throw new Error('Production startup blocked: set a unique ADMIN_PASSWORD of at least 14 characters.');
  }
}
