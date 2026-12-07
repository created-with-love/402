import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';

// .env лежить у корені монорепо
config({ path: '../../.env' });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env['DATABASE_URL'] },
});
