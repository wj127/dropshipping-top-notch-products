import { Entity, PrimaryKey, Property, Enum, ManyToOne, Index } from '@mikro-orm/core';
import type { SourceName, ObservationStatus } from '@prm/types';
import type { SourceRun } from './SourceRun.js';
import type { CanonicalProduct } from './CanonicalProduct.js';

@Entity({ tableName: 'raw_product_observations' })
export class RawProductObservation {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string;

  @ManyToOne('SourceRun', { fieldName: 'source_run_id' })
  sourceRun!: SourceRun;

  @Enum({ items: () => ['TIKTOK_CREATIVE_CENTER', 'META_AD_LIBRARY'] })
  @Index()
  sourceName!: SourceName;

  @Property({ type: 'text', nullable: true })
  externalId?: string;

  @Property({ type: 'text' })
  title!: string;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @Property({ type: 'text', nullable: true })
  sourceUrl?: string;

  @Property({ type: 'text', nullable: true })
  imageUrl?: string;

  @Property({ type: 'text', nullable: true })
  sellerName?: string;

  @Property({ type: 'text', nullable: true })
  region?: string;

  @Property({ type: 'text', nullable: true })
  category?: string;

  @Property({ type: 'text', nullable: true })
  priceText?: string;

  @Property({ type: 'text', nullable: true })
  currency?: string;

  @Property({ type: 'text', nullable: true })
  normalizedTitle?: string;

  @Enum({
    items: () => ['PENDING', 'RESOLVED', 'SKIPPED'],
    default: 'PENDING',
  })
  @Index()
  status!: ObservationStatus;

  @ManyToOne('CanonicalProduct', { nullable: true, fieldName: 'canonical_product_id' })
  canonicalProduct?: CanonicalProduct;

  @Property({ type: 'timestamptz' })
  observedAt!: Date;

  @Property({ type: 'json', nullable: true })
  rawPayload?: unknown;

  @Property({ type: 'timestamptz', defaultRaw: 'now()', onCreate: () => new Date() })
  createdAt!: Date;
}
