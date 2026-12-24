# Indonesia Occupancy Atlas

Research companion for **Seasonal and Spatial Patterns of Star-Rated Hotel Occupancy in Indonesia: Evidence from Provincial Monthly Data, 2023–2025**.

Open the published GitHub Pages site to explore provincial occupancy and seasonality, compare the three analytical panels, inspect calendar-month profiles and descriptive association estimates, and download the data, figures, editable methodological workflow and reproduction package.

## Local use

Run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory and open `http://127.0.0.1:8000/`. HTTP serving is required for the browser to load the local data files. No API key, paid services, external scripts or map tiles are used.

## Data and attribution

- **Source:** Badan Pusat Statistik (BPS), official monthly star-rated hotel room occupancy and domestic-tourist-trip destination province aggregate tables, 2023–2025 (accessed 24 December 2026). Study-derived calculations are clearly distinguished from official national BPS rates. Source URLs, access dates, data definitions and redistribution conditions are documented in [data/README.md](data/README.md) and [the download register](data/download_manifest.csv).
- **Geometry:** © OpenStreetMap contributors, indicative October 2026 reference geometry, Open Database License (ODbL) 1.0; see [geometry provenance](data/geometry-provenance.md) and [geometry licence](data/OSM-SOURCE-DATA-LICENSE.md). Display geometry is not an official historical boundary dataset. BPS statistical data and OSM geometry are kept separately.
- Editorial hero illustration was generated with Antigravity’s native image-generation subagent (Nano Banana) on 24 December 2026. It depicts a fictional tropical Indonesian hotel, not a research observation or real study site.

This independent research companion is not an official BPS or journal website. No respondent records, individual hotel data, private information, or reviewer-only appendices are included.

The [literature map](data/literature/README.md) contains only derived, native VOSviewer 1.6.20 outputs from a curated set of 26 documents and does not represent a systematic or Scopus-wide corpus. Original titles and abstracts are excluded.
