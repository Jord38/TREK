import { Migration } from '@mikro-orm/migrations';

/**
 * A place, and a place saved in a collection, can be in more categories than
 * the one it already has.
 *
 * The main category stays where it was, on `places.category_id` and
 * `collection_places.category_id`: it still names the map pin and the
 * Uncategorized filter entry. `place_categories` and
 * `collection_place_categories` hold the extra ones, one row per place and
 * category, and never repeat the main category. Both foreign keys cascade, so
 * a place or a category going takes its rows with it; deleting a category
 * leaves the main `category_id` of other places on its own `SET NULL` rule.
 */
export class Migration20200101046370_a_place_can_carry_more_categories extends Migration {
  override name = 'Migration20200101046370_a_place_can_carry_more_categories';

  override up(): void {
    this.addSql(`
      CREATE TABLE IF NOT EXISTS place_categories (
        place_id INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
        category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
        PRIMARY KEY (place_id, category_id)
      )
    `);
    this.addSql('CREATE INDEX IF NOT EXISTS idx_place_categories_category_id ON place_categories(category_id)');
    this.addSql(`
      CREATE TABLE IF NOT EXISTS collection_place_categories (
        collection_place_id INTEGER NOT NULL REFERENCES collection_places(id) ON DELETE CASCADE,
        category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
        PRIMARY KEY (collection_place_id, category_id)
      )
    `);
    this.addSql(
      'CREATE INDEX IF NOT EXISTS idx_collection_place_categories_category_id ON collection_place_categories(category_id)',
    );
  }
}
