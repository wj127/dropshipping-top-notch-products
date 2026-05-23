import { MikroORM } from '@mikro-orm/postgresql';
import { mikroOrmConfig } from '@prm/db';

export async function migrateUp(): Promise<void> {
  console.log('Running pending migrations...');
  const orm = await MikroORM.init(mikroOrmConfig);

  try {
    const migrator = orm.getMigrator();
    const pending = await migrator.getPendingMigrations();
    console.log(`Found ${pending.length} pending migration(s)`);

    if (pending.length > 0) {
      const executed = await migrator.up();
      console.log(`Executed ${executed.length} migration(s):`);
      executed.forEach((migration) => console.log(`  ✓ ${migration.name}`));
    } else {
      console.log('No pending migrations.');
    }
  } finally {
    await orm.close(true);
  }
}

export async function migrateCreate(): Promise<void> {
  console.log('Creating new migration...');
  const orm = await MikroORM.init(mikroOrmConfig);

  try {
    const migrator = orm.getMigrator();
    const migration = await migrator.createMigration();
    console.log(`Created migration: ${migration.fileName}`);
  } finally {
    await orm.close(true);
  }
}

export async function migrateFresh(): Promise<void> {
  console.log('Dropping all tables and re-running migrations...');
  const orm = await MikroORM.init(mikroOrmConfig);

  try {
    const generator = orm.getSchemaGenerator();
    await generator.dropSchema();
    console.log('Schema dropped.');

    const migrator = orm.getMigrator();
    const executed = await migrator.up();
    console.log(`Executed ${executed.length} migration(s):`);
    executed.forEach((migration) => console.log(`  ✓ ${migration.name}`));
  } finally {
    await orm.close(true);
  }
}
