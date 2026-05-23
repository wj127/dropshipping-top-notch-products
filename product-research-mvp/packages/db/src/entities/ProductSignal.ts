import { Entity, PrimaryKey, Property, Enum, ManyToOne, Index } from '@mikro-orm/core';
import type { SourceName } from '@prm/types';
import type { CanonicalProduct } from './CanonicalProduct.js';

@Entity({ tableName: 'product_signals' })
export class ProductSignal {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string;

  @ManyToOne('CanonicalProduct', {
    fieldName: 'canonical_product_id',
    deleteRule: 'cascade',
  })
  canonicalProduct!: CanonicalProduct;

  @Enum({ items: () => ['TIKTOK_CREATIVE_CENTER', 'META_AD_LIBRARY', 'GOOGLE_TRENDS'] })
  @Index()
  sourceName!: SourceName;

  @Property({ type: 'timestamptz' })
  @Index()
  signalDate!: Date;

  @Property({ type: 'int', nullable: true })
  adCount?: number;

  @Property({ type: 'int', nullable: true })
  advertiserCount?: number;

  @Property({ type: 'float', nullable: true })
  trendScore?: number;

  @Property({ type: 'float', nullable: true })
  trendSlope30d?: number;

  @Property({ type: 'float', nullable: true })
  trendSlope90d?: number;

  @Property({ type: 'float', nullable: true })
  creativeDiversity?: number;

  @Property({ type: 'int', nullable: true })
  supplierCount?: number;

  @Property({ type: 'float', nullable: true })
  avgSourceCost?: number;

  @Property({ type: 'float', nullable: true })
  avgRating?: number;

  @Property({ type: 'int', nullable: true })
  shippingDaysMin?: number;

  @Property({ type: 'int', nullable: true })
  shippingDaysMax?: number;

  @Property({ type: 'float', nullable: true })
  reviewSentimentScore?: number;

  @Property({ type: 'float', nullable: true })
  competitionScore?: number;

  @Property({ type: 'float', nullable: true })
  operationalRiskScore?: number;

  @Property({ type: 'json', nullable: true })
  metadata?: Record<string, unknown>;

  @Property({ type: 'timestamptz', defaultRaw: 'now()', onCreate: () => new Date() })
  createdAt!: Date;
}
