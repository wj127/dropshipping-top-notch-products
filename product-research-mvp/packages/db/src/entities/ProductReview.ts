import { Entity, PrimaryKey, Property, Enum, ManyToOne } from '@mikro-orm/core';
import type { ReviewDecision } from '@prm/types';
import type { CanonicalProduct } from './CanonicalProduct.js';

@Entity({ tableName: 'product_reviews' })
export class ProductReview {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string;

  @ManyToOne('CanonicalProduct', {
    fieldName: 'canonical_product_id',
    deleteRule: 'cascade',
  })
  canonicalProduct!: CanonicalProduct;

  @Property({ type: 'text', nullable: true })
  reviewer?: string;

  @Enum({ items: () => ['WATCHLIST', 'TEST', 'REJECT'] })
  decision!: ReviewDecision;

  @Property({ type: 'text', nullable: true })
  notes?: string;

  @Property({ type: 'timestamptz', defaultRaw: 'now()', onCreate: () => new Date() })
  createdAt!: Date;
}
