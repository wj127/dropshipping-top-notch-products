#!/usr/bin/env bun
import { Command } from 'commander';
import { migrateUp, migrateCreate, migrateFresh } from './commands/migrate.js';
import { runTikTokCommand } from './commands/collect-tiktok.js';
import { runMetaCommand } from './commands/collect-meta.js';
import { runTikTokAuthCommand } from './commands/tiktok-auth.js';

const program = new Command();

program
  .name('prm')
  .description('Product Research MVP — CLI tools')
  .version('0.0.1');

const migrateCmd = program.command('migrate').description('Database migration commands');

migrateCmd
  .command('up')
  .description('Run pending migrations')
  .action(migrateUp);

migrateCmd
  .command('create')
  .description('Create a new migration')
  .action(migrateCreate);

migrateCmd
  .command('fresh')
  .description('Drop all tables and re-run migrations')
  .action(migrateFresh);

const runCmd = program.command('run').description('Run collectors');

program
  .command('tiktok-auth')
  .description('Open TikTok Creative Center and wait for manual login before saving the session')
  .option('--region <region>', 'Region code', 'US')
  .action(runTikTokAuthCommand);

runCmd
  .command('tiktok')
  .description('Run TikTok Creative Center collector')
  .option('--region <region>', 'Region code', 'US')
  .option('--category <category>', 'Product category')
  .option('--query <query>', 'Search query')
  .option('--period <days>', 'Lookback period in days', '30')
  .option('--limit <count>', 'Maximum ads to collect')
  .option('--page <page>', 'Top Ads API page number')
  .option('--order-by <orderBy>', 'Top Ads API order_by value')
  .option(
    '--page-param <key=value>',
    'Additional Creative Center page query parameter',
    collectOptionValue,
    [],
  )
  .option(
    '--api-param <key=value>',
    'Additional Top Ads API query parameter',
    collectOptionValue,
    [],
  )
  .action(runTikTokCommand);

runCmd
  .command('meta')
  .description('Run Meta Ad Library collector')
  .requiredOption('--query <query>', 'Search query')
  .option('--region <region>', 'Region code', 'US')
  .action(runMetaCommand);

program.parse(process.argv);

function collectOptionValue(value: string, previous: string[]): string[] {
  return [...previous, value];
}
