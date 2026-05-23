import { Entity, PrimaryKey, Property, Enum, ManyToOne, Index } from '@mikro-orm/core';
import type { SourceName } from '@prm/types';
import type { CanonicalProduct } from './CanonicalProduct.js';

@Entity({ tableName: 'product_aliases' })
export class ProductAlias {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string;

  @ManyToOne('CanonicalProduct', {
    fieldName: 'canonical_product_id',
    deleteRule: 'cascade',
  })
  canonicalProduct!: CanonicalProduct;

  @Property({ type: 'text' })
  aliasText!: string;

  @Property({ type: 'text' })
  @Index()
  normalizedAlias!: string;

  @Enum({
    items: () => ['TIKTOK_CREATIVE_CENTER', 'META_AD_LIBRARY', 'GOOGLE_TRENDS'],
    nullable: true,
  })
  sourceName?: SourceName;

  @Property({ type: 'float', nullable: true })
  confidence?: number;

  @Property({ type: 'timestamptz', defaultRaw: 'now()', onCreate: () => new Date() })
  createdAt!: Date;
}
