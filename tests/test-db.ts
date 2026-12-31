import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { generateDrizzleJson, generateMigration } from 'drizzle-kit/api'
import * as schema from '@/lib/db/schema'

type Query = { text: string; params: unknown[] }

/** In-memory Postgres with the parts of the Neon HTTP driver the app uses. */
export async function createTestDb() {
  const client = new PGlite()
  const statements = await generateMigration(
    generateDrizzleJson({}),
    generateDrizzleJson(schema),
  )
  for (const statement of statements) await client.exec(statement)

  const db = Object.assign(drizzle(client, { schema }), {
    async batch(queries: PromiseLike<unknown>[]) {
      const results = []
      for (const query of queries) results.push(await query)
      return results
    },
  })

  const sql = Object.assign(
    (strings: TemplateStringsArray, ...params: unknown[]): Query => ({
      text: strings.reduce((text, part, i) => `${text}$${i}${part}`),
      params,
    }),
    {
      transaction: (queries: Query[]) =>
        client.transaction(async (tx) => {
          const results = []
          for (const q of queries) results.push((await tx.query(q.text, q.params)).rows)
          return results
        }),
    },
  )

  return { db, sql }
}
