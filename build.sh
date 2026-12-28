#!/bin/sh
# 4 作（パズル・ピンボール・神経衰弱・えひめの神経衰弱）とゲーム選択ポータルを、1 つのフォルダに組み立てる。
#   使い方： sh build.sh            → このフォルダの docs/ に作る（GitHub Pages が公開するフォルダ）
#            sh build.sh <出力先>   → 指定したフォルダに作る（手元の確認用）
# ゲームを直すときは、今までどおり ../orange-vikings-<名前>/ を直してから、これをもう一度走らせる（出力先は毎回作り直す）。
# 入れるのは「各ゲームのリポジトリが公開してよいとしているファイル」だけ：
#   git が管理しているファイルと、まだ管理していない新しいファイル。各ゲームの .gitignore が外しているもの（仕様書・一部の写真など）は入れない。
#   そのうえで、テストと説明の文書も入れない。
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(dirname "$HERE")
OUT=${1:-"$HERE/docs"}
mkdir -p "$OUT"
LIST=$(mktemp)
trap 'rm -f "$LIST"' EXIT
for g in puzzle pinball memory ehime; do
  SRC="$ROOT/orange-vikings-$g"
  [ -f "$SRC/index.html" ] || { echo "見つかりません: $SRC" >&2; exit 1; }
  git -C "$SRC" -c core.quotepath=false ls-files -co --exclude-standard \
    | grep -v -E '^(tests/|\.gitignore$|\.nojekyll$|robots\.txt$)|\.md$|(^|/)\.DS_Store$' > "$LIST"
  rm -rf "$OUT/$g"
  rsync -a --files-from="$LIST" "$SRC/" "$OUT/$g/"
done
cp "$HERE/src/index.html" "$HERE/src/portal.css" "$HERE/src/manifest.webmanifest" "$OUT/"
printf 'User-agent: *\nDisallow: /\n' > "$OUT/robots.txt"
: > "$OUT/.nojekyll"
echo "できました: $OUT"
du -sh "$OUT" | cut -f1
