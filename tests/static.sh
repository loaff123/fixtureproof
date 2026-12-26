#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir "$1"
cp .nojekyll index.html app.mjs worker.mjs engine.mjs report.mjs samples.mjs site.css LICENSE "$1/"
