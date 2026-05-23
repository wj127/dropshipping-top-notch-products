import { Entity, PrimaryKey, Property, ManyToOne, Index } from '@mikro-orm/core';
import type { CanonicalProduct } from './CanonicalProduct.js';

@Entity({ tableName: 'product_scores' })
export class ProductScore {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string;

  @ManyToOne('CanonicalProduct', {
    fieldName: 'canonical_product_id',
    deleteRule: 'cascade',
  })
  @Index()
  canonicalProduct!: CanonicalProduct;

  @Property({ type: 'text' })
  @Index()
  scoreVersion!: string;

  @Property({ type: 'float' })
  finalScore!: number;

  @Property({ type: 'float', nullable: true })
  adPresenceScore?: number;

  @Property({ type: 'float', nullable: true })
  creativeDiversityScore?: number;

  @Property({ type: 'float', nullable: true })
  trendStabilityScore?: number;

  @Property({ type: 'float', nullable: true })
  estimatedMarginScore?: number;

  @Property({ type: 'float', nullable: true })
  supplierConfidenceScore?: number;

  @Property({ type: 'float', nullable: true })
  saturationPenalty?: number;

  @Property({ type: 'float', nullable: true })
  operationalRiskPenalty?: number;

  @Property({ type: 'json', nullable: true })
  explanation?: Record<string, unknown>;

  @Property({ type: 'timestamptz', defaultRaw: 'now()', onCreate: () => new Date() })
  computedAt!: Date;
}
