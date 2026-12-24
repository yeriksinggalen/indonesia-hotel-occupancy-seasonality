# Public analytical data
Derived aggregate data from BPS official statistical tables, accessed 24 December 2026. The six original official aggregate CSVs and four harmonized aggregate panels are provided in raw/ and processed/ with a per-file download manifest and SHA-256. No microdata or publication PDFs are included. Data are not fabricated. See `summary.json` metadata and `source_register.csv` for direct URLs, access date, citation, source bytes and SHA-256.

`main32` denotes 32 stable non-Papua provinces 2023–25; `sensitivity32` the same provinces 2024–25; `sensitivity38` 38 provinces in 2024–25. `province_year` contains means and within-year observed ranges; do not describe those as repeated seasonal amplitudes. `province_month` contains calendar-month means pooled across panel years. `national_official_bps_tpk.csv` is the original official national benchmark; do not conflate it with the equally weighted province-month means.

BPS terms: https://www.bps.go.id/id/term-of-use ; no implied BPS sponsorship or endorsement. To obtain the six raw input CSVs, open each official URL in the source register, select the reference year, click Unduh → CSV, and rename using the exact raw_file name; verify SHA-256. The underlying source may change.

Exploratory models and seasonal metrics are described in the study; no causal or forecasting claim. All derived numerical results trace to the reproducibility scripts. Original national comparator is included under BPS site terms requiring attribution.
