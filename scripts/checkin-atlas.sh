#!/usr/bin/env bash
# Trim the ink dividers on the 1024 x 1536 master. Lobby left, guest room right.
set -eu
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for r in {0..4}; do
  for col in 0 1; do
    magick assets/checkin-source.png -crop "500x300+$((512*col+6))+$((307*r+4))" +repage "$tmp/$r-$col.png"
  done
done
magick montage "$tmp"/*.png -geometry +0+0 -tile 2x5 -quality 91 public/checkin.webp
