import dotenv from 'dotenv';

// Load the test environment so tests never touch the development database.
dotenv.config({ path: '.env.test', override: true });
