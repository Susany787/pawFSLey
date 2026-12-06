import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";

export function openDemoDatabase(filename) {
  const sqlite = new DatabaseSync(filename);
  sqlite.exec("PRAGMA foreign_keys=ON");
  let version = sqlite.prepare("PRAGMA user_version").get().user_version;
  const migrations = readdirSync(new URL("../migrations/", import.meta.url))
    .map(name => ({name, version:Number(name.match(/^(\d+)_.*\.sql$/)?.[1])}))
    .filter(file => Number.isInteger(file.version) && file.version > version)
    .sort((a,b) => a.version-b.version);
  for (const migration of migrations) {
    const sql = readFileSync(new URL("../migrations/"+migration.name,import.meta.url),"utf8");
    sqlite.exec("BEGIN;"+sql+"; PRAGMA user_version="+migration.version+"; COMMIT;");
    version = migration.version;
  }
  return {
    sqlite,
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      return {
        bind(...params) {
          return {
            first: () => statement.get(...params) ?? null,
            run: () => ({meta:statement.run(...params)}),
            execute() {
              if (statement.columns().length) return {results:statement.all(...params)};
              return this.run();
            },
          };
        },
      };
    },
    batch(statements) {
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        const results = statements.map(s => s.execute());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
