# Julien’s portfolio

A static HTML, CSS, and JavaScript portfolio with a scroll-driven hero and a spatial project explorer.

## Preview locally

From this directory:

```powershell
py -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173. The achievements gallery uses fetch, so serving the folder is recommended instead of opening index.html directly.

## Project demos

- PulseWatch: `/projects/pulsewatch/`
- FoodShare: `/projects/foodshare/`

Both are clearly labelled sample-data demos. They use browser storage and do not access production databases or run the Python backends. The portfolio artwork is an interface preview with illustrative sample data.

The complete Python applications are in `../Personal Projects 1/monitoring-platform` and `../Personal Projects 1/food-donation-platform`. Their READMEs contain run and test instructions.

After changing those applications’ public frontend assets, refresh the portfolio copies from this directory:

```powershell
node scripts/sync-project-demos.cjs
```

The sync script copies frontend HTML/CSS/JS and preview artwork only. It forces sample-data mode in the portfolio copies.

## Interaction

The project showcase starts after 0.5 seconds on entry and resumes after 0.5 seconds without input. Dragging, typing, and clicking interrupt it. The footer motion control and system reduced-motion settings disable automatic animation.

## Achievements collection

The gallery has four collections: certificates, testimonials, awards and recognition, and personal moments. It features two excerpts from original OCBC recommendations and provides search, topic filters, date/title sorting, and a document viewer with page navigation, zoom, rotation, and keyboard controls.

- `assets/achievements/manifest.json` is the file inventory. Run `py generate_manifest.py` from this directory after adding images to the existing asset folders.
- `assets/achievements/catalog.json` provides readable titles, issuers, topics, dates, descriptions, and optional quotation excerpts. Related pages belong to one entry’s `documents` array.
- Exact dates use `YYYY-MM-DD`; use `year` when only the year is available. Omit both when the source does not give a date.
- `rotation` corrects a sideways document in the viewer without changing the source image.
- New files in the manifest still appear with a filename-based label until their catalog metadata is added.

All original achievement images are retained. The current catalog groups 31 source files into 29 entries.
