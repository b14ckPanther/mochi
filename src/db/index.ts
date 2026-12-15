import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

/** Server only. The pooled Neon URL, over HTTP: no open connections to leak on serverless. */
export const db = drizzle(neon(process.env.DATABASE_URL!), { schema });
export { schema };
