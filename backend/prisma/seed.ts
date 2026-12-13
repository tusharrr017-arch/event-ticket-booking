import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Category, PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number, hour = 19) => {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const accounts = [
  { name: 'Admin', email: 'admin@example.com', password: 'admin123', role: Role.ADMIN },
  { name: 'Demo User', email: 'user@example.com', password: 'user123', role: Role.USER },
];

const events = [
  // The two edge cases come first in time, so they head the "soonest first" list.
  { code: 'SPRT-002', name: 'Pro Kabaddi Final', venue: 'Shree Shiv Chhatrapati Complex, Pune', category: Category.sports, startsAt: inDays(30, 20), price: 650, seatsAvailable: 3 },
  { code: 'THEA-001', name: 'Mughal-e-Azam: The Musical', venue: 'NCPA, Mumbai', category: Category.theatre, startsAt: inDays(32, 18), price: 2200, seatsAvailable: 0 },
  { code: 'CONF-002', name: 'XP & Craftsmanship Summit', venue: 'Taj Lands End, Mumbai', category: Category.conference, startsAt: inDays(38, 10), price: 2999, seatsAvailable: 80 },
  { code: 'THEA-002', name: 'Comedy Night with Zakir Khan', venue: 'Siri Fort Auditorium, Delhi', category: Category.theatre, startsAt: inDays(45, 21), price: 999, seatsAvailable: 150 },
  { code: 'CONC-001', name: 'Arijit Singh Live', venue: 'DY Patil Stadium, Mumbai', category: Category.concert, startsAt: inDays(52), price: 3499, seatsAvailable: 250 },
  { code: 'SPRT-001', name: 'IPL: MI vs CSK', venue: 'Wankhede Stadium, Mumbai', category: Category.sports, startsAt: inDays(60, 19), price: 1800, seatsAvailable: 500 },
  { code: 'CONC-002', name: 'Indie Nights: Prateek Kuhad', venue: 'Phoenix Marketcity, Pune', category: Category.concert, startsAt: inDays(74), price: 1499, seatsAvailable: 120 },
  { code: 'CONF-001', name: 'React India 2027', venue: 'Goa Convention Centre', category: Category.conference, startsAt: inDays(90, 9), price: 6999, seatsAvailable: 400 },
];

async function main() {
  for (const { password, ...account } of accounts) {
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.upsert({
      where: { email: account.email },
      update: { role: account.role },
      create: { ...account, passwordHash },
    });
  }

  for (const event of events) {
    // Re-running the seed refreshes dates and seats, so the demo never goes stale.
    await prisma.event.upsert({ where: { code: event.code }, update: event, create: event });
  }

  console.log(`Seeded ${accounts.length} accounts and ${events.length} events.`);
  console.log('Admin login: admin@example.com / admin123');
  console.log('User login:  user@example.com / user123');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
