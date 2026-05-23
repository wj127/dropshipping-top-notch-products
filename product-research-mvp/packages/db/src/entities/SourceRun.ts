import {
  Entity,
  PrimaryKey,
  Property,
  Enum,
  OneToMany,
  Collection,
} from '@mikro-orm/core';
import type { SourceName, SourceRunStatus } from '@prm/types';
import type { RawProductObservation } from './RawProductObservation.js';

@Entity({ tableName: 'source_runs' })
export class SourceRun {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string;

  @Enum({ items: () => ['TIKTOK_CREATIVE_CENTER', 'META_AD_LIBRARY', 'GOOGLE_TRENDS'] })
  sourceName!: SourceName;

  @Enum({
    items: () => ['PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED'],
    default: 'PENDING',
  })
  status!: SourceRunStatus;

  @Property({ type: 'text', nullable: true })
  query?: string;

  @Property({ type: 'text', nullable: true })
  region?: string;

  @Property({ type: 'text', nullable: true })
  category?: string;

  @Property({ type: 'int', default: 0 })
  observationCount: number = 0;

  @Property({ type: 'text', nullable: true })
  errorMessage?: string;

  @Property({ type: 'timestamptz', nullable: true })
  startedAt?: Date;

  @Property({ type: 'timestamptz', nullable: true })
  completedAt?: Date;

  @Property({ type: 'timestamptz', defaultRaw: 'now()', onCreate: () => new Date() })
  createdAt!: Date;

  @Property({ type: 'timestamptz', defaultRaw: 'now()', onCreate: () => new Date(), onUpdate: () => new Date() })
  updatedAt!: Date;

  @OneToMany('RawProductObservation', 'sourceRun')
  observations = new Collection<RawProductObservation>(this);
}
