import { prisma } from '../config/database.js';
import { hashPassword } from '../utils/hash.js';

async function seed() {
  const email = 'admin@amrutam.com';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Admin user already exists');
    return;
  }
  const passwordHash = await hashPassword('Password@1234');
  await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'ADMIN',
      profile: {
        create: {
          firstName: 'System',
          lastName: 'Admin',
        },
      },
    },
  });
  console.log('Seeded admin successfully');
}

seed().catch(console.error);
