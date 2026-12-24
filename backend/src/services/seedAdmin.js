import { config } from '../config.js';
import { User } from '../models/User.js';
import { hashPassword } from '../utils/auth.js';

export async function seedAdmin() {
  if (!config.adminEmail || !config.adminPassword) {
    console.log('[seed] ADMIN_EMAIL/ADMIN_PASSWORD not set. Skipping admin seed.');
    return null;
  }
  const email = config.adminEmail;
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = 'admin';
    if (existing.name !== 'Krikbuzz Admin') existing.name = 'Krikbuzz Admin';
    if (config.adminPassword) existing.passwordHash = await hashPassword(config.adminPassword);
    await existing.save();
    console.log(`[seed] admin account ready: ${email}`);
    return existing;
  }
  try {
    const admin = await User.create({
      name: 'Krikbuzz Admin',
      email,
      passwordHash: await hashPassword(config.adminPassword),
      role: 'admin',
      points: 0,
    });
    console.log(`[seed] admin account created: ${email}`);
    return admin;
  } catch (e) {
    // Two instances can start together. If the other one created the admin
    // first, update that account instead of crashing this instance.
    if (e?.code === 11000) {
      const raced = await User.findOne({ email });
      if (!raced) throw e;
      raced.role = 'admin';
      raced.name = 'Krikbuzz Admin';
      await raced.save();
      console.log(`[seed] admin account ready (race resolved): ${email}`);
      return raced;
    }
    throw e;
  }
}
