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
