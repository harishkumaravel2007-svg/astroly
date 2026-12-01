import 'dotenv/config';
import { app } from './app.js';
import { seedDatabase } from './prisma/seed.js';

const PORT = Number(process.env.PORT || 4000);

async function bootstrap() {
  await seedDatabase();
  app.listen(PORT, () => {
    console.log(`VAKYA ASTRO – Professional Edition API running on http://localhost:${PORT}`);
    console.log(`OpenAPI docs available at http://localhost:${PORT}/api/docs`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
