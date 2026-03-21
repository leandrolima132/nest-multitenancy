/**
 * Bootstrap do primeiro SUPER_ADMIN da plataforma.
 * Uso: npx prisma db seed  (requer DATABASE_URL)
 */
import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '../generated/prisma/client';

async function main() {
  const databaseUrl = process.env.DATABASE_URL ?? 'file:./dev.db';
  const adapter = new PrismaBetterSqlite3({ url: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  try {
    const email =
      process.env.SEED_SUPER_ADMIN_EMAIL ?? 'admin@platform.local';
    const password =
      process.env.SEED_SUPER_ADMIN_PASSWORD ?? 'ChangeMe123!';

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.log('Seed: super admin já existe:', email);
      return;
    }

    await prisma.user.create({
      data: {
        name: 'Platform Admin',
        email,
        password: bcrypt.hashSync(password, 10),
        roles: ['SUPER_ADMIN'],
        accountStatus: 'ACTIVE',
      },
    });

    console.log('Seed: super admin criado:', email);
    console.log('      (defina SEED_SUPER_ADMIN_EMAIL / SEED_SUPER_ADMIN_PASSWORD em produção)');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
