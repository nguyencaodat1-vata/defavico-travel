import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const previewOwner = 'preview-admin@example.invalid';

class LocalStatement {
  constructor(database, sql, values = []) {
    this.database = database;
    this.sql = sql;
    this.values = values;
  }

  bind(...values) {
    return new LocalStatement(this.database, this.sql, values);
  }

  first(field) {
    const row = this.database.prepare(this.sql).get(...this.values);
    if (!row) return null;
    return field === undefined ? row : row[field] ?? null;
  }

  execute() {
    const statement = this.database.prepare(this.sql);
    if (statement.columns().length) {
      return { success: true, results: statement.all(...this.values), meta: { changes: 0 } };
    }
    const result = statement.run(...this.values);
    return { success: true, results: [], meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid) } };
  }

  all() { return this.execute(); }
  run() { return this.execute(); }
}

function transaction(database, action) {
  database.exec('BEGIN IMMEDIATE');
  try {
    const value = action();
    database.exec('COMMIT');
    return value;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function initialize(database, migrationsDir) {
  database.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
  database.exec('CREATE TABLE IF NOT EXISTS _local_migrations (name TEXT PRIMARY KEY)');
  const seen = database.prepare('SELECT name FROM _local_migrations WHERE name=?');
  const saveMigration = database.prepare('INSERT INTO _local_migrations(name) VALUES(?)');
  const migrations = readdirSync(migrationsDir).filter(name => name.endsWith('.sql')).sort();
  for (const name of migrations) {
    transaction(database, () => {
      if (!seen.get(name)) {
        database.exec(readFileSync(join(migrationsDir, name), 'utf8'));
        saveMigration.run(name);
      }
    });
  }
  database.exec('CREATE TABLE IF NOT EXISTS _local_objects (key TEXT PRIMARY KEY, body BLOB NOT NULL, metadata TEXT NOT NULL, etag TEXT NOT NULL)');
}

function localBucket(database) {
  // Saving the body and metadata in a single row keeps a retried upload atomic.
  const write = database.prepare('INSERT OR REPLACE INTO _local_objects (key,body,metadata,etag) VALUES(?,?,?,?)');
  const read = database.prepare('SELECT body,metadata,etag FROM _local_objects WHERE key=?');
  return {
    async put(key, body, options = {}) {
      const bytes = new Uint8Array(await new Response(body).arrayBuffer());
      const etag = createHash('sha256').update(bytes).digest('hex');
      write.run(key, bytes, JSON.stringify(options.httpMetadata || {}), etag);
      return { key, size: bytes.byteLength, etag, httpEtag: '"' + etag + '"' };
    },
    get(key) {
      const row = read.get(key);
      if (!row) return null;
      const httpMetadata = JSON.parse(row.metadata);
      return {
        key, size: row.body.byteLength, etag: row.etag, httpEtag: '"' + row.etag + '"',
        httpMetadata, body: row.body,
        writeHttpMetadata(headers) {
          if (httpMetadata.contentType) headers.set('Content-Type', httpMetadata.contentType);
          if (httpMetadata.cacheControl) headers.set('Cache-Control', httpMetadata.cacheControl);
        },
      };
    },
  };
}

export function createLocalEnv({ dataDir = join(root, '.local'), migrationsDir = join(root, 'drizzle'), ownerEmail = previewOwner } = {}) {
  let database;
  if (dataDir === ':memory:') {
    database = new DatabaseSync(':memory:');
  } else {
    mkdirSync(dataDir, { recursive: true });
    database = new DatabaseSync(join(dataDir, 'preview.sqlite'));
  }
  initialize(database, migrationsDir);
  return {
    DB: {
      prepare: sql => new LocalStatement(database, sql),
      batch: statements => transaction(database, () => statements.map(statement => statement.execute())),
    },
    BUCKET: localBucket(database),
    OWNER_EMAIL: ownerEmail,
    close: () => database.close(),
  };
}
