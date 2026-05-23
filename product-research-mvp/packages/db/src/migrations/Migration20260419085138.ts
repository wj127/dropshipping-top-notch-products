import { Migration } from '@mikro-orm/migrations';

export class Migration20260419085138 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "canonical_products" ("id" uuid not null default gen_random_uuid(), "canonical_name" text not null, "normalized_name" text not null, "category" text null, "subcategory" text null, "problem_solved" text null, "status" text check ("status" in ('ACTIVE', 'REJECTED', 'ARCHIVED')) not null default 'ACTIVE', "first_observed_at" timestamptz null, "last_observed_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), constraint "canonical_products_pkey" primary key ("id"));`);
    this.addSql(`alter table "canonical_products" add constraint "canonical_products_normalized_name_unique" unique ("normalized_name");`);

    this.addSql(`create table "product_aliases" ("id" uuid not null default gen_random_uuid(), "canonical_product_id" uuid not null, "alias_text" text not null, "normalized_alias" text not null, "source_name" text check ("source_name" in ('TIKTOK_CREATIVE_CENTER', 'META_AD_LIBRARY', 'GOOGLE_TRENDS')) null, "confidence" real null, "created_at" timestamptz not null default now(), constraint "product_aliases_pkey" primary key ("id"));`);
    this.addSql(`create index "product_aliases_normalized_alias_index" on "product_aliases" ("normalized_alias");`);

    this.addSql(`create table "product_reviews" ("id" uuid not null default gen_random_uuid(), "canonical_product_id" uuid not null, "reviewer" text null, "decision" text check ("decision" in ('WATCHLIST', 'TEST', 'REJECT')) not null, "notes" text null, "created_at" timestamptz not null default now(), constraint "product_reviews_pkey" primary key ("id"));`);

    this.addSql(`create table "product_scores" ("id" uuid not null default gen_random_uuid(), "canonical_product_id" uuid not null, "score_version" text not null, "final_score" real not null, "ad_presence_score" real null, "creative_diversity_score" real null, "trend_stability_score" real null, "estimated_margin_score" real null, "supplier_confidence_score" real null, "saturation_penalty" real null, "operational_risk_penalty" real null, "explanation" jsonb null, "computed_at" timestamptz not null default now(), constraint "product_scores_pkey" primary key ("id"));`);
    this.addSql(`create index "product_scores_canonical_product_id_index" on "product_scores" ("canonical_product_id");`);
    this.addSql(`create index "product_scores_score_version_index" on "product_scores" ("score_version");`);

    this.addSql(`create table "product_signals" ("id" uuid not null default gen_random_uuid(), "canonical_product_id" uuid not null, "source_name" text check ("source_name" in ('TIKTOK_CREATIVE_CENTER', 'META_AD_LIBRARY', 'GOOGLE_TRENDS')) not null, "signal_date" timestamptz not null, "ad_count" int null, "advertiser_count" int null, "trend_score" real null, "trend_slope30d" real null, "trend_slope90d" real null, "creative_diversity" real null, "supplier_count" int null, "avg_source_cost" real null, "avg_rating" real null, "shipping_days_min" int null, "shipping_days_max" int null, "review_sentiment_score" real null, "competition_score" real null, "operational_risk_score" real null, "metadata" jsonb null, "created_at" timestamptz not null default now(), constraint "product_signals_pkey" primary key ("id"));`);
    this.addSql(`create index "product_signals_source_name_index" on "product_signals" ("source_name");`);
    this.addSql(`create index "product_signals_signal_date_index" on "product_signals" ("signal_date");`);

    this.addSql(`create table "source_runs" ("id" uuid not null default gen_random_uuid(), "source_name" text check ("source_name" in ('TIKTOK_CREATIVE_CENTER', 'META_AD_LIBRARY', 'GOOGLE_TRENDS')) not null, "status" text check ("status" in ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED')) not null default 'PENDING', "query" text null, "region" text null, "category" text null, "observation_count" int not null default 0, "error_message" text null, "started_at" timestamptz null, "completed_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), constraint "source_runs_pkey" primary key ("id"));`);

    this.addSql(`create table "raw_product_observations" ("id" uuid not null default gen_random_uuid(), "source_run_id" uuid not null, "source_name" text check ("source_name" in ('TIKTOK_CREATIVE_CENTER', 'META_AD_LIBRARY')) not null, "external_id" text null, "title" text not null, "description" text null, "source_url" text null, "image_url" text null, "seller_name" text null, "region" text null, "category" text null, "price_text" text null, "currency" text null, "normalized_title" text null, "status" text check ("status" in ('PENDING', 'RESOLVED', 'SKIPPED')) not null default 'PENDING', "canonical_product_id" uuid null, "observed_at" timestamptz not null, "raw_payload" jsonb null, "created_at" timestamptz not null default now(), constraint "raw_product_observations_pkey" primary key ("id"));`);
    this.addSql(`create index "raw_product_observations_source_name_index" on "raw_product_observations" ("source_name");`);
    this.addSql(`create index "raw_product_observations_status_index" on "raw_product_observations" ("status");`);

    this.addSql(`alter table "product_aliases" add constraint "product_aliases_canonical_product_id_foreign" foreign key ("canonical_product_id") references "canonical_products" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table "product_reviews" add constraint "product_reviews_canonical_product_id_foreign" foreign key ("canonical_product_id") references "canonical_products" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table "product_scores" add constraint "product_scores_canonical_product_id_foreign" foreign key ("canonical_product_id") references "canonical_products" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table "product_signals" add constraint "product_signals_canonical_product_id_foreign" foreign key ("canonical_product_id") references "canonical_products" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table "raw_product_observations" add constraint "raw_product_observations_source_run_id_foreign" foreign key ("source_run_id") references "source_runs" ("id") on update cascade;`);
    this.addSql(`alter table "raw_product_observations" add constraint "raw_product_observations_canonical_product_id_foreign" foreign key ("canonical_product_id") references "canonical_products" ("id") on update cascade on delete set null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "product_aliases" drop constraint "product_aliases_canonical_product_id_foreign";`);

    this.addSql(`alter table "product_reviews" drop constraint "product_reviews_canonical_product_id_foreign";`);

    this.addSql(`alter table "product_scores" drop constraint "product_scores_canonical_product_id_foreign";`);

    this.addSql(`alter table "product_signals" drop constraint "product_signals_canonical_product_id_foreign";`);

    this.addSql(`alter table "raw_product_observations" drop constraint "raw_product_observations_canonical_product_id_foreign";`);

    this.addSql(`alter table "raw_product_observations" drop constraint "raw_product_observations_source_run_id_foreign";`);

    this.addSql(`drop table if exists "canonical_products" cascade;`);

    this.addSql(`drop table if exists "product_aliases" cascade;`);

    this.addSql(`drop table if exists "product_reviews" cascade;`);

    this.addSql(`drop table if exists "product_scores" cascade;`);

    this.addSql(`drop table if exists "product_signals" cascade;`);

    this.addSql(`drop table if exists "source_runs" cascade;`);

    this.addSql(`drop table if exists "raw_product_observations" cascade;`);
  }

}
