# Bar Assistant Public Data

This is default data that gets imported when creating a new bar in Bar Assistant.

## Data structure

Data structure is defined by JSON schema.

- Every recipe should have a unique folder name, [usually a slug of the cocktail name](https://stackoverflow.com/questions/19335215/what-is-a-slug).
- For data integrity, you can use this folder name as unqiue `_id` reference when writing recipes to reference other data (like ingredients, glass types, methods...).
- Images related to the recipe are stored in the root folder of the recipe.
- You can add multiple images and reference them by their filename when adding a new recipe.
- Name a single image `{recipe_slug}.{extension}`. For multiple images, use `{recipe_slug}-{image-number}.{extension}`, for example: `old-fashioned-1.jpg` and `old-fashioned-2.webp`.
- All images must have copyright information, preferebly author of the image. For example: `Punch | John Doe`, `Imbibe magazine`, `Salvador Dali`

## Contributing

Merge requests with new recipes suggestions, or recipe edits are welcome.

## Translations and recipe knowledge

The [knowledge directory](knowledge) adds text and teaching material to the starter pack. The records in `data/` remain authoritative for ingredients, quantities, strengths, images and attribution. Applications can continue to import them independently.

| File | Purpose |
| --- | --- |
| `cocktails.json`, `ingredients.json` | Simplified Chinese names, aliases, descriptions, preparation notes and flavor vocabulary, keyed by the original `_id`. A name marked `editorial` is a suggested rendering. |
| `translations/`, `vocabulary/` | Recipe text, ingredient descriptions and names, and catalog terms for Czech, Dutch, Finnish, French, German, Croatian, Italian, Polish and Swedish. The English text index lets clients recognize unchanged source text on public menus without IDs. |
| `gear.json`, `techniques.json` | Glassware, utensils, method names, technique instructions and examples. Examples refer to recipe IDs and tools to model identifiers. |
| `terms.json`, `units.json` | Chinese search terms and flavor mappings, and the server's volume conversions in milliliters. A missing conversion means the unit cannot be treated as a known volume. |

Colors, suggested vessel sizes and flavor descriptions are educational estimates. Keep unknown values unknown. The `strength_unverified` flag distinguishes missing evidence from a verified alcohol-free ingredient.

When updating starter records, match translations by ID and review changed text, notes and garnishes. A garnish may be specified in the instructions. The English index contains only translatable source fields and does not replace a recipe. Update it with the reviewed translations.

Run `node knowledge/check.mjs` with Node.js 22 or later from the repository root to check references, source text, language keys, quantities in translated instructions and equipment examples. This read-only check requires no packages. Editorial review is still necessary.

## Cleaning an export

Run `./cleanup.sh --dry-run` to validate and preview an imported dataset, then
run `./cleanup.sh` to normalize cocktail and ingredient folders, IDs,
references, image names and formats, and timestamps. The script requires Bash
4.3+, `jq`, and FFmpeg with the `libwebp` encoder.

### Cocktail tags

Use tags that make sense to the recipe, try to keep total tags between 1 and 5. Some examples:

- By taste: `Bright`, `Bitter`, `Herbacious`, `Citrusy`, `Fruity`, `Floral`, `Savory`, `Smokey`, `Spicy`, `Sweet`, `Tart`
- By riff/type: `Negroni`, `Manhattan`, `Old fashioned`, `Sour`, `Flip`, `Spritz`, `Fizz`, `Cooler`, `Frozen`, `Julep`, `Swizzle`
- Other common ones: `Summer`, `Winter`, `Tiki`, `Virgin`, `Wine`

## Image guidelines

These are strong suggestions, but not mandatory.

Ingredient images:
- Use transparent background WebP image of the ingredient
- Clamp to max height of 600
- Trim empty space around image
- Compress the image
- Downgrade to 80% of image quality

Cocktail images:
- Use WebP format
- Clamp to max height of 1400
- Compress image with 80% quality
