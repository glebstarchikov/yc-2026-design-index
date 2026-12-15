#!/bin/sh
# Build 640px and 960px WebP siblings for the directory srcset.
# Sources stay the 1200px files in public/screenshots/{W26,S26}/.
set -e
cd "$(dirname "$0")/../public/screenshots"
find W26 S26 -name '*.webp' -print0 | xargs -0 -P 8 -I{} sh -c '
  src="$1"
  mkdir -p "w640/$(dirname "$src")" "w960/$(dirname "$src")"
  ffmpeg -y -loglevel error -i "$src" -vf "scale=640:-1:flags=lanczos" -c:v libwebp -quality 76 -compression_level 4 "w640/$src"
  ffmpeg -y -loglevel error -i "$src" -vf "scale=960:-1:flags=lanczos" -c:v libwebp -quality 80 -compression_level 4 "w960/$src"
' sh {}
