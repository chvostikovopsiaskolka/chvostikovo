from pathlib import Path
import json
import sys
p = Path(sys.argv[1])
def read(a, phase, markers):
    name, code, sec = (p/a/(phase+'.status')).read_text().split()
    assert name == phase and code == '0' and int(sec) > 0
    observed = [line for line in (p/a/(phase+'.log')).read_text().splitlines() if line.startswith('QA_SPLIT_PHASE ')]
    assert observed == ['QA_SPLIT_PHASE '+m+' PASS' for m in markers]
    results = json.loads((p/a/phase/'results.json').read_text())['results']
    assert all(row['status'] == 'PASS' for row in results)
    return sorted(json.dumps(row, sort_keys=True) for row in results)
aw = read('A', 'webkit', [])
bw = read('B', 'webkit', [])
a = read('A', 'whole', ['prefix','body'])
prefix = read('B', 'prefix', ['prefix'])
body = read('B', 'body', ['body'])
assert a and aw and sorted(prefix+body) == a and aw == bw
for arm in ('A','B'):
    name, code, seconds = (p/arm/'result').read_text().split()
    assert name == arm and code == '0' and int(seconds) > 0
    print(name, seconds+'s', ', '.join(f.read_text().strip() for f in sorted((p/arm).glob('*.status'))))
print(f'Parity: Chromium {len(a)}, WebKit {len(aw)} matching reported checks; both split phase markers passed.')
