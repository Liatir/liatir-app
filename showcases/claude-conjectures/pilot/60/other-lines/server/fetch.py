#!/usr/bin/env python3
"""Download the listed files into /data/inputs and accept each only on its published size and MD5.

EBI serves the same files at two official addresses. On 25 December 2026 its usual one gave about 7 MB/s and refused
connections, and its Globus endpoint about 60 MB/s over many small ranges, so ranges come from Globus and fall back to the
other. The EBI server can write its own XML error message into the data (see ../../two-forms/README.md): a range holding
one is fetched again. Finished ranges are remembered, and those an interrupted aria2 left behind are kept, so the script
can be started again. usage: fetch.py <list: url md5 bytes per line> >> /root/fetch.log
"""
import hashlib, os, struct, sys, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

DIR, STATE, LOG = '/data/inputs', '/root/ranges', '/root/fetch.log'
RANGE, WORKERS = 32 << 20, 32
EBI, GLOBUS = 'https://ftp.sra.ebi.ac.uk', 'https://g-a8b222.dd271.03c0.data.globus.org'
FAULT = b'<Error><Code>'


def say(line):
    print(line, flush=True)


def from_aria2(control, size):
    """The ranges whose pieces are all marked complete in an aria2 control file."""
    data = open(control, 'rb').read()
    at = 10 + struct.unpack('>I', data[6:10])[0]
    piece, total, _, length = struct.unpack('>IQQI', data[at:at + 24])
    bits = data[at + 24:at + 24 + length]
    assert total == size, control
    has = lambda p: bits[p >> 3] >> (7 - (p & 7)) & 1
    return {i for i in range((size + RANGE - 1) // RANGE)
            if all(has(p) for p in range(i * RANGE // piece, (min(size, (i + 1) * RANGE) - 1) // piece + 1))}


class File:
    def __init__(self, url, md5, size):
        self.url, self.md5, self.size, self.name = url, md5, int(size), os.path.basename(url)
        self.path, self.state, control = f'{DIR}/{self.name}', f'{STATE}/{self.name}', f'{DIR}/{self.name}.aria2'
        self.count, self.lock = (self.size + RANGE - 1) // RANGE, threading.Lock()
        self.done = {int(x) for x in open(self.state)} if os.path.exists(self.state) else set()
        if os.path.exists(control):
            self.done |= from_aria2(control, self.size)
            open(self.state, 'w').writelines(f'{i}\n' for i in sorted(self.done))
            os.remove(control)
        elif not self.done and os.path.exists(self.path) and os.path.getsize(self.path) == self.size:
            self.done = set(range(self.count))
        self.out = os.open(self.path, os.O_WRONLY | os.O_CREAT, 0o644)

    def fetch(self, i):
        start, stop = i * RANGE, min(self.size, (i + 1) * RANGE)
        for attempt in range(10000):
            url = self.url if attempt % 4 == 3 else self.url.replace(EBI, GLOBUS)
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={'Range': f'bytes={start}-{stop - 1}'}), timeout=45) as answer:
                    data = answer.read() if answer.status == 206 else b''
                if len(data) == stop - start and FAULT not in data:
                    break
            except Exception:
                pass
            time.sleep(min(30, 2 + attempt))
        os.pwrite(self.out, data, start)
        with self.lock:
            self.done.add(i)
            open(self.state, 'a').write(f'{i}\n')
            return len(self.done) == self.count

    def check(self):
        digest = hashlib.md5()
        with open(self.path, 'rb') as f:
            while block := f.read(1 << 24):
                digest.update(block)
        good = os.path.getsize(self.path) == self.size and digest.hexdigest() == self.md5
        say(f'{"OK" if good else "BAD"} {self.name} {time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}')
        return good


def main():
    os.makedirs(DIR, exist_ok=True)
    os.makedirs(STATE, exist_ok=True)
    verified = {line.split()[1] for line in open(LOG) if line.startswith('OK ')}
    files = [f for f in (File(*line.split()) for line in open(sys.argv[1]) if os.path.basename(line.split()[0]) not in verified)]
    for round_ in range(3):
        with ThreadPoolExecutor(WORKERS) as ranges, ThreadPoolExecutor(4) as checks:
            results = {}
            def one(f, i):
                if f.fetch(i):
                    results[f] = checks.submit(f.check)
            for f in files:
                missing = [i for i in range(f.count) if i not in f.done]
                say(f'# {f.name}: {len(missing)} of {f.count} ranges to fetch')
                if not missing:
                    results[f] = checks.submit(f.check)
                for i in missing:
                    ranges.submit(one, f, i)
            ranges.shutdown(wait=True)
            files = [f for f in files if not results[f].result()]
        for f in files:
            f.done.clear()
            open(f.state, 'w').close()
    say('FETCH-DONE')


main()
