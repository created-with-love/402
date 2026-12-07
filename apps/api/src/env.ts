import { config } from 'dotenv';
import { resolve } from 'node:path';

// .env лежить у корені монорепо
config({ path: resolve(__dirname, '../../../.env'), quiet: true });
