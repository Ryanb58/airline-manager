# Airline Manager physical atlas

`public/atlas/` contains the original *rendered* map: 289 WebP images, 9.15 MB total. The application never talks to a map server. The app-shell builder includes all of them; `src/atlas.ts` only needs Canvas 2D and the browser's image decoder. Neither the Python pipeline nor the large source datasets are needed for the game build, deployment or play.

## Sources and attribution

* Made with [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) public-domain data at 1:10m: Natural Earth I land cover 2.0.0, land 5.1.1, lakes and rivers 5.0.0, roads 5.0.0 and administrative boundary lines 5.1.0.
* NOAA National Geophysical Data Center, 2009. *ETOPO1 1 Arc-Minute Global Relief Model*. NOAA National Centers for Environmental Information. Ice surface, cell-registered float grid. Accessed December 31, 2026.
* Amante, C. and B. W. Eakins, 2009. *ETOPO1 1 Arc-Minute Global Relief Model: Procedures, Data Sources and Analysis*. NOAA Technical Memorandum NESDIS NGDC-24, National Geophysical Data Center, [doi:10.7289/V5C8276M](https://doi.org/10.7289/V5C8276M).
* NOAA National Centers for Environmental Information, 2022. *ETOPO 2022 15 Arc-Second Global Relief Model*, [doi:10.25921/fd45-gt74](https://doi.org/10.25921/fd45-gt74). Ice surface, 135–90°W and 15–60°N. Accessed December 31, 2026.

The map is a stylized game illustration, not for navigation. Boundaries are generalized and do not express a position on territorial claims. NOAA did not produce or endorse this game.

## Art and runtime

`atlas.py` projects the elevation models and vectors to Web Mercator. Different scales of directional slope shading bring out both ridgelines and whole mountain ranges. Natural Earth's vegetation chroma informs the sage/cream/sand palette; the painted shelf washes combine actual depth with several distance-to-shore bands. Supersampled roads, watercourses and boundaries sit above the terrain. The west has a more detailed feathered inset; detail falls off at the poles.

* `world.webp` — 1280² overview and fallback.
* `mX-Y.webp` — 4×4 regional index, 4096 px world width.
* `X-Y.webp` — 16×16 detail index, 16384 px nominal world width; polar rows use half-resolution artwork.
* `hX-Y.webp` — 4×4 home-region inset in a 32×32 index, 32768 px equivalent width.

The renderer wraps longitude, snaps shared edges to device pixels and retains at most 18 image references. The caller provides a DPR-scaled context and the displayed world width in CSS pixels. `paintAtlas()` returns `false` while the required images are still loading. Cache the painted background when it returns `true`; repaint it after camera or size changes.

## Local verification

With the project's dependencies and Playwright Chromium installed, run `node_modules/.bin/node scripts/atlas-check.mjs`. This checks the entire file manifest, intercepts network requests with local WebP files, and verifies ten cameras for readiness and pixel coverage, including both sides of the antimeridian, fractional DPR, mixed-resolution sheet boundaries, California, Europe, Japan and Antarctica. It is a renderer test, not a service worker or physical-device benchmark.

## Re-creating the assets (optional)

From the project root, using Bash, Linux and Python 3.12. Run in a **fresh, trusted** scratch directory with several GB of free space; the intermediate raster and projected vector caches are reused. Use a new directory to invalidate all intermediates. The global run produces intermediate images required by the western run. These commands replace the generated images in the project.

```bash
set -eu
pipeline="$PWD/scripts/atlas.py"
work=$(mktemp -d)
cd "$work"
python3 -m venv env
. env/bin/activate
pip install numpy==2.6.0 pillow==13.0.0 pyshp==3.2.1 rasterio==1.5.2 opencv-python-headless==5.1.0.95

fetch_zip() {
  curl -fLsS --retry 2 "$1" -o data.zip
  unzip -qo data.zip
}
ne=https://naturalearth.s3.amazonaws.com
for f in land lakes rivers_lake_centerlines; do
  fetch_zip "$ne/10m_physical/ne_10m_$f.zip"
done
for f in admin_0_boundary_lines_land admin_1_states_provinces_lines roads; do
  fetch_zip "$ne/10m_cultural/ne_10m_$f.zip"
done
fetch_zip "$ne/10m_raster/NE1_LR_LC.zip"
noaa=https://www.ngdc.noaa.gov/mgg/global/relief
fetch_zip "$noaa/ETOPO1/data/ice_surface/cell_registered/binary/etopo1_ice_c_f4.zip"
for f in ETOPO_2022_v1_15s_N{30,45,60}W{135,120,105}_surface.tif; do
  curl -fLsS --retry 2 -O "$noaa/ETOPO2022/data/15s/15s_surface_elev_gtif/$f"
done
python "$pipeline"
python "$pipeline" --west
```
