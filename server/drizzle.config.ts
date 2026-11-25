import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  // Only needed for `drizzle-kit` commands that talk to the database
  dbCredentials: { url: process.env.DIRECT_DATABASE_URL ?? '' },
})
