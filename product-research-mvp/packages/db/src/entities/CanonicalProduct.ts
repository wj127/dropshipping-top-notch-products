import {
  Entity,
  PrimaryKey,
  Property,
  Enum,
  OneToMany,
  Collection,
  Unique,
} from '@mikro-orm/core';
import type { CanonicalProductStatus } from '@prm/types';
import type { ProductAlias } from './ProductAlias.js';
import type { RawProductObservation } from './RawProductObservation.js';
import type { ProductSignal } from './ProductSignal.js';
import type { ProductScore } from './ProductScore.js';
import type { ProductReview } from './ProductReview.js';

@Entity({ tableName: 'canonical_products' })
export class CanonicalProduct {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string;

  @Property({ type: 'text' })
  canonicalName!: string;

  @Property({ type: 'text' })
  @Unique()
  normalizedName!: string;

  @Property({ type: 'text', nullable: true })
  category?: string;

  @Property({ type: 'text', nullable: true })
  subcategory?: string;

  @Property({ type: 'text', nullable: true })
  problemSolved?: string;

  @Enum({
    items: () => ['ACTIVE', 'REJECTED', 'ARCHIVED'],
    default: 'ACTIVE',
  })
  status!: CanonicalProductStatus;

  @Property({ type: 'timestamptz', nullable: true })
  firstObservedAt?: Date;

  @Property({ type: 'timestamptz', nullable: true })
  lastObservedAt?: Date;

  @Property({ type: 'timestamptz', defaultRaw: 'now()', onCreate: () => new Date() })
  createdAt!: Date;

  @Property({ type: 'timestamptz', defaultRaw: 'now()', onCreate: () => new Date(), onUpdate: () => new Date() })
  updatedAt!: Date;

  @OneToMany('ProductAlias', 'canonicalProduct')
  aliases = new Collection<ProductAlias>(this);

  @OneToMany('RawProductObservation', 'canonicalProduct')
  observations = new Collection<RawProductObservation>(this);

  @OneToMany('ProductSignal', 'canonicalProduct')
  signals = new Collection<ProductSignal>(this);

  @OneToMany('ProductScore', 'canonicalProduct')
  scores = new Collection<ProductScore>(this);

  @OneToMany('ProductReview', 'canonicalProduct')
  reviews = new Collection<ProductReview>(this);
}
