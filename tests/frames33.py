"""Summarize delivered gfxinfo reports. Frame history may cover fewer frames."""
import csv
import json
import re
from pathlib import Path
from statistics import median
import sys

def read_number(pattern, text):
    match = re.search('^' + pattern + r':\s+(\d+)', text, re.M)
    if not match:
        raise ValueError(pattern)
    return int(match[1])

def summarize(root, name, version):
    values, deadlines = [], []
    for i in range(1, 6):  # Skip warm-up.
        path = root / 'Android' / f'{name}-{i}.txt'
        data = path.read_text(encoding='utf-8')
        frames = read_number('Total frames rendered', data)
        slow = read_number('Janky frames', data)
        values.append(dict(frames=frames, janky=slow, rate=round(100*slow/frames, 2),
                           p95=read_number('95th percentile', data)))
        with path.with_name(path.stem+'-frames.csv').open(encoding='utf-8', newline='') as f:
            recorded = [x for x in csv.DictReader(f) if x['Flags'] == '0']
            deadlines.extend(int(x['FrameCompleted']) > int(x['FrameDeadline']) for x in recorded)
    summary = json.loads((root / '性能' / f'Android-{version}.json').read_text(encoding='utf-8'))
    pct = median(x['rate'] for x in values)
    p95 = median(x['p95'] for x in values)
    if (values, pct, p95) != (summary['rounds'], summary['medianJankRate'], summary['medianP95']):
        raise ValueError('统计记录和报告不一致 ' + version)
    total = sum(x['frames'] for x in values)
    slow = sum(x['janky'] for x in values)
    print(f'Android {version}  gfxinfo 卡顿帧 {slow}/{total}  每轮卡顿率中位数 {pct}%  P95 中位数 {p95} ms')
    print(f'另计  逐帧记录超出截止时间 {sum(deadlines)}/{len(deadlines)}')

if __name__ == '__main__':
    folder = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[3] / '实测与截图'
    for key, number in [('old', '3.3'), ('new', '3.3.1')]:
        summarize(folder, key, number)
