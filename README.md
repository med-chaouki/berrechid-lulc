# Berrechid Land Cover 2025

An independent, non-official study of land use and land cover in Berrechid Province, Morocco. The static map explores three periods in 2025 using Sentinel-1, Sentinel-2 and a Random Forest classification produced in Google Earth Engine.

## Explore

The site offers period maps, change maps, class areas, transition matrices and accuracy tables. Switch between English and French using the buttons at the top.

![P1 map and accuracy panel](docs/screenshots/map-p1.png)

![French change view](docs/screenshots/change-fr.png)

[Mobile layout](docs/screenshots/mobile-fr.png)

## Project files

- `gee/berrechid_lulc.js` contains the classification and export workflow.
- `scripts/prepare_web_data.py` builds web images and area and change tables from the exports.
- `docs/` contains the static site and generated web data.
- [Study report](report/REPORT.md) describes the method, accuracy and limitations.
- [Area and change results](report/RESULTS_AREAS.md) contains the generated tables.

## Run locally

The generated site can be served without Python geospatial dependencies.

~~~powershell
python -m http.server 8000 -d docs
~~~

Open [http://localhost:8000](http://localhost:8000). Leaflet and OpenStreetMap tiles require an internet connection.

## Rebuild the web data

1. Run `gee/berrechid_lulc.js` in the Earth Engine Code Editor. Set `ROOT` to your own assets and start the export tasks in the Tasks tab.
2. Place the exported files in `data/raw/`. The build requires `Berrechid_LULC_P1.tif`, `Berrechid_LULC_P2.tif`, `Berrechid_LULC_P3.tif` and `Berrechid_accuracy.csv`. Include `Berrechid_boundary.geojson` for the map outline.
3. Build using the following commands.

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe scripts/prepare_web_data.py
~~~

Raw exports are excluded from Git. The generated maps are displayed at 30 m and the classification grid is 10 m.

## Limitations

P1 misses about two thirds of reference bare-soil pixels. Validation pixels within polygons are correlated and water has only 60 test pixels. The NDVI thresholds and P1 reference correction were chosen after initial test results. Only P1 bare-soil polygons were reviewed individually. P1 scores are therefore not directly comparable with P2 and P3. Areas are unadjusted pixel counts. Changes include seasonal dynamics and classification errors from both dates, especially for P1 bare soil. See the [report](report/REPORT.md) for details.

## Deploy on Vercel

Import the GitHub repository into Vercel as a new project. Choose **Other** as the framework preset, leave the root directory at the repository root, leave the build command empty and set the output directory to `docs`. Deploy on the Hobby plan. No backend or database is required.

## Browser checks

With the local server running, install Playwright and its Chromium browser, then run:

~~~powershell
.\.venv\Scripts\python.exe -m pip install playwright
.\.venv\Scripts\python.exe -m playwright install chromium
.\.venv\Scripts\python.exe scripts/check_web.py
~~~

The check exercises all six map views, the French switch and a narrow viewport. It refreshes the screenshots in `docs/screenshots/`.
