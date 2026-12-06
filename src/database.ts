import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

import Database from 'better-sqlite3';

const migrations = [
  `
  CREATE TABLE IF NOT EXISTS feeds (
    id INTEGER PRIMARY KEY,
    url TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL
  ) STRICT;

  CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY,
    feed_id INTEGER NOT NULL REFERENCES feeds (id) ON DELETE CASCADE,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    UNIQUE (channel_id, feed_id)
  ) STRICT;

  CREATE TABLE IF NOT EXISTS seen_articles (
    feed_id INTEGER NOT NULL REFERENCES feeds (id) ON DELETE CASCADE,
    article_id TEXT NOT NULL,
    PRIMARY KEY (feed_id, article_id)
  ) STRICT;
  `,
];

function migrate(database: Database.Database): void {
  const version = database.pragma('user_version', { simple: true }) as number;
  const pending = migrations.slice(version);
  if (pending.length === 0) return;

  const upgrade = database.transaction(() => {
    for (const migration of pending) {
      database.exec(migration);
    }
    database.pragma(`user_version = ${String(migrations.length)}`);
  });
  upgrade();
}

export function openDatabase(path: string): Database.Database {
  mkdirSync(dirname(path), { recursive: true });
  const database = new Database(path);
  migrate(database);
  return database;
}
