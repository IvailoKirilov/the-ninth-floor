#!/bin/bash
# Runs every test in both languages, two at a time. Needs Node.js and Playwright:  npm i playwright && npx playwright install chromium
# Use:  tests/run.sh          all tests
#       tests/run.sh save     only the tests whose name starts with "save"
cd "$(dirname "$0")"; export OUT=${OUT:-$(mktemp -d)}
list() {
  echo texts en-US -
  for lang in en-US bg-BG; do
    for part in 1 k b 2 3 4; do echo playthrough $lang $part; done
    for part in 1 2 3 4; do echo save $lang $part; done
    for part in 1 2; do echo doors $lang $part; done
    echo story $lang -
    echo world $lang -
    for part in 1 2 3; do echo fair $lang $part; done
    for part in 1 2 3; do echo feel $lang $part; done
    for part in 0 1 2 3; do echo endings $lang $part; done
    for part in 1 2; do echo back $lang $part; done
    for part in 1 2 3; do echo stairs $lang $part; done
  done
}
one() { timeout 300 node "$1.js" "$2" "$3" > "$OUT/$1_$2_$3.txt" 2>&1; echo "$1 $2 $3: $(tail -1 "$OUT/$1_$2_$3.txt")"; grep -E "FAIL|CRASH|ERR|TIMEOUT" "$OUT/$1_$2_$3.txt"; }
export -f one
list | grep -E "^${1:-}" | xargs -P "${JOBS:-2}" -L 1 bash -c 'one "$@"' _
echo "Details are in $OUT"
