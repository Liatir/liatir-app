"""Resumable public archive transfer inside Liatir, following other-lines/server/fetch.py."""
import concurrent.futures
import http.client
import hashlib
import json
import os
from pathlib import Path
import struct
import threading
import time
import urllib.request

EBI='https://ftp.sra.ebi.ac.uk'
GLOBUS='https://g-a8b222.dd271.03c0.data.globus.org'
CHUNK=32<<20

def check_reply(status,content,lo,hi,size):
    # Globus returns a wildcard total. Offsets and final length still have to match.
    span=f'bytes {lo}-{hi}/'
    return status==206 and content in (span+str(size),span+'*')

def completed(control,size):
    raw=control.read_bytes()
    start=10+struct.unpack('>I',raw[6:10])[0]
    piece,total,_,length=struct.unpack('>IQQI',raw[start:start+24])
    if size!=total or not piece or CHUNK%piece: raise ValueError('incompatible range control')
    bits=raw[start+24:start+24+length]
    return {i for i in range((size+CHUNK-1)//CHUNK)
            if all(bits[p//8] & (128>>(p%8)) for p in range(i*CHUNK//piece,(min(size,(i+1)*CHUNK)-1)//piece+1))}

def transfer(dest,url,md5,size,workers=24):
    start=time.monotonic()
    size=int(size)
    path=Path(dest)
    if not url.startswith(EBI+'/vol1/fastq/') or url.split('/')[-1]!=path.name: raise ValueError(url)
    state=Path(str(path)+'.ranges')
    aria=Path(str(path)+'.aria2')
    total=(size+CHUNK-1)//CHUNK
    done=set()
    if path.exists():
        if state.exists(): done={int(x.split()[0]) for x in state.read_text().splitlines() if x}
        elif aria.exists(): done=completed(aria,size)
        elif path.stat().st_size==size: done=set(range(total))
        else: raise ValueError('partial file without range records')
    if not done.issubset(range(total)): raise ValueError('invalid range records')
    if not state.exists(): state.write_text(''.join(f'{i} existing\n' for i in sorted(done)))
    old=len(done)
    lock=threading.Lock()
    fd=os.open(path,os.O_WRONLY|os.O_CREAT,0o644)
    def read(lo,hi,endpoint):
        req=urllib.request.Request(url.replace(EBI,endpoint),headers={'Range':f'bytes={lo}-{hi}'})
        with urllib.request.urlopen(req,timeout=35) as reply:
            if not check_reply(reply.status,reply.headers.get('Content-Range'),lo,hi,size):
                raise ValueError('not the requested range')
            data=reply.read(hi-lo+2)
        if len(data)!=hi-lo+1 or b'<Error><Code>' in data: raise ValueError('damaged range')
        return data

    def fetch(i):
        lo,hi=i*CHUNK,min(size,(i+1)*CHUNK)-1
        # A failed 32 MiB request can be recovered in smaller pieces. Never mark
        # a range complete until all of its bytes are present.
        at=lo
        attempt=0
        used=set()
        while at<=hi:
            endpoint=EBI if attempt%5==4 else GLOBUS
            cap=CHUNK if attempt==0 else (4<<20 if attempt<4 else 1<<20)
            try:
                data=read(at,min(hi,at+cap-1),endpoint)
            except (OSError,ValueError,EOFError,http.client.HTTPException) as error:
                with lock, open(str(state)+'.errors','a') as log: print(i,at,attempt,endpoint,error,file=log)
                attempt+=1
                if attempt>12: raise
                time.sleep(min(10,attempt))
                continue
            if os.pwrite(fd,data,at)!=len(data): raise OSError('incomplete write')
            at+=len(data)
            used.add(endpoint)
            attempt=0
        with lock, state.open('a') as out: print(i,','.join(sorted(used)),file=out)
    try:
        # Keep a bounded queue so that an endpoint failure stops this file promptly.
        with concurrent.futures.ThreadPoolExecutor(workers) as pool:
            todo=[i for i in range(total) if i not in done]
            queue=iter(todo)
            jobs=set()
            for _ in range(min(workers,len(todo))): jobs.add(pool.submit(fetch,next(queue)))
            while jobs:
                finished,jobs=concurrent.futures.wait(jobs,return_when=concurrent.futures.FIRST_COMPLETED)
                for job in finished:
                    job.result()
                    i=next(queue,None)
                    if i is not None: jobs.add(pool.submit(fetch,i))
    finally: os.close(fd)
    sha=hashlib.sha256()
    digest=hashlib.md5()
    with path.open('rb') as f:
        for buf in iter(lambda:f.read(2**23),b''):
            digest.update(buf)
            sha.update(buf)
    if path.stat().st_size!=size or digest.hexdigest()!=md5: raise ValueError('checksum '+path.name)
    return dict(url=url,mirror=url.replace(EBI,GLOBUS),size=size,md5=md5,sha256=sha.hexdigest(),
                ranges=total,reused=old,seconds=round(time.monotonic()-start,3))
