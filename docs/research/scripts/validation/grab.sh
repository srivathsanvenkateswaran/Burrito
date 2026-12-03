#!/bin/bash
# grab.sh <id> <sec...> : full frame + composite of title bar and right panel
V=research-local/scratch/video
id=$1; shift
for t in "$@"; do
  f=$V/frames/${id}_$t.png
  ffmpeg -loglevel error -y -ss $t -i $V/$id.1080.mp4 -frames:v 1 $f
  ffmpeg -loglevel error -y -i $f -filter_complex "[0]crop=1000:40:390:45,scale=2000:-1,pad=2000:120[a];[0]crop=420:1040:1500:40[b];[b]pad=2000:1040[b2];[a][b2]vstack" $V/frames/${id}_${t}_z.png
done
