"""Generate the searchable catalog from the three attributed source files."""
import csv
import json
import re
import sys
from pathlib import Path

source = Path(sys.argv[1])
target = Path(__file__).resolve().parent
ref = json.loads((source / 'compatibility.json').read_text(encoding='utf-8'))['data']
pcparts = json.loads((source / 'pcparts-cpu.json').read_text(encoding='utf-8'))
with (source / 'gpuark.csv').open(encoding='utf-8-sig', newline='') as stream:
    ark = list(csv.DictReader(stream))

def tidy(name):
    return ' '.join(re.sub(r'[®™©]', '', name).split())

def key(name):
    return re.sub(r'[^a-z0-9]', '', name.lower())

def cpu_kind(name):
    if re.search(r'\blaptop\b|\bmobile\b|\bCore (?:Ultra )?\d+ \d{3}[UVH]\w*\b|\bi[3579]-\d{3,5}(?:HX|HK|HS|H|U|MQ|HQ|QM|M|Y)\w*\b|\bRyzen \d \w*\d{3,4}(?:HX|HS|H|U|C)\b', name, re.I):
        return 'mobile'
    return 'desktop'

def gpu_kind(name):
    if re.search(r'\b(?:iris|intel (?:hd|uhd|gma|i810|i815)|radeon (?:vega [1-9]|graphics)|integrated)\b|\bradeon [4678]\d0M\b', name, re.I):
        return 'integrated'
    if re.search(r'\b(?:laptop|mobile|notebook|max-q|mobility)\b|\bgo\s*\d{3,4}|\b[A-Z]?\d{3,4}M(?: XT)?\b', name, re.I):
        return 'mobile'
    return 'desktop'

cpus, gpus = {}, {}
def add_cpu(name):
    name = tidy(name)
    match = re.match(r'^(AMD|Intel)\s+', name, flags=re.I)
    if match:
        cpus.setdefault(key(name), [name, 'AMD' if match[1].upper() == 'AMD' else 'Intel', cpu_kind(name)])

def add_gpu(name, brand, explicit_kind=None):
    name = tidy(name)
    if brand == 'NVIDIA':
        name = re.sub(r'^(?:NVIDIA )?GeForce\s+', '', name, flags=re.I)
    elif brand == 'AMD':
        name = re.sub(r'^(?:AMD|ATI)\s+(?=Radeon\b)', '', name, flags=re.I)
    elif re.match(r'^Arc\s+', name, re.I):
        name = 'Intel ' + name
    if not name:
        return
    inferred = gpu_kind(name)
    kind = 'integrated' if inferred == 'integrated' else explicit_kind or inferred
    if kind == 'integrated':
        name = re.sub(r'\s+\((?:Integrated|Laptop)\)$', '', name, flags=re.I)
    if kind == 'mobile':
        name = re.sub(r'\s+(?:Laptop GPU|Laptop|Mobile|Notebook)$', '', name, flags=re.I) + ' (Laptop)' if '(Laptop)' not in name else name
    gpus.setdefault((key(name), brand), [name, brand, kind])

for cpu in ref['cpus']:
    add_cpu(cpu['name'])
for cpu in pcparts:
    add_cpu(cpu['name'])
for gpu in ref['gpus']:
    if gpu['brand'] in ('AMD','Intel','NVIDIA'):
        add_gpu(gpu['name'], gpu['brand'], {'mobile':'mobile','integrated':'integrated'}.get(gpu.get('device_class')))
for item in ark:
    brand = {'amd':'AMD','int':'Intel','nvd':'NVIDIA'}.get(item['vendor'])
    if brand and item['is_retail_board'].lower() == 'false':
        add_gpu(item['name'], brand)

def write(file, variable, values):
    lines = [f'  {json.dumps(item, ensure_ascii=False)},' for item in sorted(values, key=lambda item:item[0].casefold())]
    output = f'import type {{ HardwareEntry }} from "./catalog-types.ts"\n\nexport const {variable}: HardwareEntry[] = [\n' + '\n'.join(lines) + '\n]\n'
    (target / file).write_text(output, encoding='utf-8', newline='\n')

write('cpu-catalog.ts','cpuCatalog',cpus.values())
write('gpu-catalog.ts','gpuCatalog',gpus.values())
print(f'{len(cpus)} CPU names; {len(gpus)} GPU names')
