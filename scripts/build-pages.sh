#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p pages
cp index.html ./*.js ./*.css soft-wood-hop.mp3 pages/
cp -R assets compact sfx pages/
