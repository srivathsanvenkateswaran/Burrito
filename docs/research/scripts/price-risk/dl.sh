#!/bin/bash
cd "$(dirname "$0")/../yt-price"
for id in "$@"; do
  if ls *_"$id".txt >/dev/null 2>&1; then continue; fi
  for try in 1 2 3 4; do
    lang=en-orig; [ $try -ge 2 ] && [ $((try%2)) -eq 0 ] && lang=en
    yt-dlp -q --no-warnings --skip-download --write-auto-subs --sub-langs "$lang" --sub-format vtt -o "%(upload_date)s_%(id)s.%(ext)s" "https://www.youtube.com/watch?v=$id" 2>>dl.err
    f=$(ls *_"$id".en*.vtt 2>/dev/null | head -1)
    if [ -n "$f" ]; then python3 -I ../../bin/vtt2txt.py "$f" "${f%%.en*}.txt"; echo "ok $id"; break; fi
    echo "retry $id $try $lang"; sleep $((25*try))
  done
  sleep 8
done
echo ALLDONE
