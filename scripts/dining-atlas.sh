#!/usr/bin/env bash
# ImageMagick 7. Hand-checked cell edges on the 1254px master.
set -eu
src=assets/dining-source.png
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for r in {0..4}; do
  for col in {0..5}; do
    convert "$src" -crop "209x209+$((209*col))+$((209*r))" +repage \
      -bordercolor white -border 2 -alpha set -fuzz 11% -fill none -draw 'alpha 0,0 floodfill' \
      -background none -gravity center -extent 224x224 "$tmp/$r-$col.png"
  done
  convert "$src" -crop "202x202+$((209*r+4))+1049" +repage -resize 224x224 "$tmp/5-$r.png"
done
convert -size 224x224 xc:none "$tmp/5-5.png"
montage "$tmp"/*.png -geometry +0+0 -tile 6x6 -background none -quality 92 public/dining.webp
