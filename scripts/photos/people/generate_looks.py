"""
Era looks for the artist cast: the same synthetic face in each era's look.

Plain text-to-image can't keep one identity across outfits, so this keeps the
face itself. For every cast face (artist-faces.json) and every era look
(data/eras/eraStyles.ts), the portrait goes to an SD 1.5 photoreal INPAINTING
model on the AI Horde with the face opaque and everything else transparent:
hair, clothes and setting are repainted around the face, which stays exactly
the same. The original full-resolution face is then pasted back with a
feathered edge, and the whole photo gets the era's color grade so the face
sits in the new light.

  py scripts/photos/people/generate_looks.py [--concurrency 16] [--only adm008:luxe,...] [--log FILE]

Resumable: finished looks (.raw/looks/<face>-<look>.webp) are skipped and
in-flight jobs are re-attached from .raw/looks-inflight.json. Rebuilds the game
manifest (build_artist_pack.py) every 20 looks and at the end. Never keeps the
PC awake (jobs that expire while it sleeps are resubmitted).

Free-tier limits (2026-10): while the Horde is busy, requests above ~613x613
need kudos up front, so the canvas is 512x704 with a 2x RealESRGAN upscale.
"""
import argparse
import base64
import io
import json
import os
import random
import re
import sys
import time
import urllib.error
import urllib.request

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, '.raw')
OUT = os.path.join(RAW, 'looks')
STATE = os.path.join(RAW, 'looks-inflight.json')
API = 'https://aihorde.net/api/v2'

W, H = 512, 704
MODELS = ['Realistic Vision Inpainting', 'Deliberate Inpainting']
JOB_TIMEOUT = 3 * 3600
MAX_TRIES = 4
REBUILD_EVERY = 20
# Order matters if the run stops early: every face gets the first looks before anyone gets the last.
AESTHETICS = ['luxe', 'y2k', 'grunge', 'noir', 'futurist', 'western', 'retro', 'minimal', 'gothic', 'sport']

NEGATIVE = ('cartoon, anime, illustration, painting, drawing, render, cgi, 3d, doll, plastic skin, airbrushed, '
            'deformed, disfigured, bad anatomy, extra fingers, extra limbs, blurry, watermark, signature, text, logo, '
            'frame, border, nsfw, nude, cleavage, lingerie, child, kid, teen, second person, two people')

# Each era look by gender: hair, clothes, setting. Two takes each, picked per face so the cast varies.
LOOKS = {
    'luxe': {
        'woman': ['long sleek glossy hair, wearing a gold sequin evening gown and diamond earrings, in a luxury hotel suite with champagne, warm golden light',
                  'glamorous voluminous blowout hair, wearing a black velvet gown and a diamond necklace, on a private jet, warm cabin light'],
        'man': ['a fresh clean fade, wearing a black velvet tuxedo jacket and a gold chain, in a luxury hotel suite with champagne, warm golden light',
                'a sharp lineup haircut, wearing a cream silk suit and a gold watch, on a private jet, warm cabin light'],
    },
    'y2k': {
        'woman': ['hair in two space buns with butterfly clips, wearing a metallic silver halter top and tinted rimless sunglasses on her head, glossy lips, early 2000s flash photo, pastel pink backdrop',
                  'sleek straight hair with chunky highlights, wearing a baby blue velour tracksuit jacket and a rhinestone choker, early 2000s flash photo, bright studio'],
        'man': ['frosted tips hair, wearing a shiny silver puffer jacket and tinted rimless sunglasses, early 2000s flash photo, pastel blue backdrop',
                'a short twisted hairstyle with a bandana, wearing an oversized white jersey and a chain, early 2000s flash photo, bright studio'],
    },
    'grunge': {
        'woman': ['messy loose curly hair, wearing an oversized plaid flannel shirt over a faded band t-shirt, in a dim garage band rehearsal room with amps, film grain, candid',
                  'shaggy messy hair, wearing a ripped black cardigan and a choker, in a graffiti-covered backstage hallway, film grain, candid'],
        'man': ['wearing a black beanie and an oversized plaid flannel shirt over a faded band t-shirt, in a dim garage band rehearsal room with amps, film grain, candid',
                'messy longer hair, wearing a worn denim jacket over a hoodie, in a graffiti-covered backstage hallway, film grain, candid'],
    },
    'noir': {
        'woman': ['black and white film noir portrait, sleek pinned-up hair, wearing a black turtleneck and pearl earrings, rain on the window behind, cigarette smoke haze, dramatic side light, high contrast',
                  'black and white film noir portrait, vintage finger waves hair, wearing a black satin dress, venetian blind shadows, dramatic side light, high contrast'],
        'man': ['black and white film noir portrait, slicked back hair, wearing a black suit, white shirt and thin black tie, rain on the window behind, cigarette smoke haze, dramatic side light, high contrast',
                'black and white film noir portrait, wearing a fedora and a long trench coat, venetian blind shadows, dramatic side light, high contrast'],
    },
    'futurist': {
        'woman': ['a sleek silver bob haircut, wearing a reflective chrome techwear jacket, in front of neon light strips, cyan and magenta lighting, futuristic stage',
                  'a sharp platinum undercut, wearing a white high-collar futuristic jacket, holographic backdrop, cyan and magenta lighting'],
        'man': ['wearing a reflective chrome techwear jacket with a high collar, in front of neon light strips, cyan and magenta lighting, futuristic stage',
                'bleached short hair, wearing a black techwear vest with straps, holographic backdrop, cyan and magenta lighting'],
    },
    'western': {
        'woman': ['wearing a tan cowboy hat, a denim jacket and a turquoise necklace, on a desert highway at golden hour sunset, warm light',
                  'long wavy hair, wearing a white fringe suede jacket and a bolo tie, in front of a desert motel sign at sunset, warm light'],
        'man': ['wearing a black cowboy hat, a suede fringe jacket and a bolo tie, on a desert highway at golden hour sunset, warm light',
                'wearing a brown cowboy hat and a denim western shirt, in front of a desert motel sign at sunset, warm light'],
    },
    'retro': {
        'woman': ['big 1970s voluminous hair, wearing a wide-collar orange silk blouse and gold hoops, wood-paneled recording studio, warm film grain, soul record vibe',
                  'a 1970s afro or feathered hair, wearing a brown suede jacket over a cream turtleneck, vintage living room with a record player, warm film grain'],
        'man': ['a 1970s afro or feathered hair, wearing a wide-collar patterned silk shirt and a gold chain, wood-paneled recording studio, warm film grain, soul record vibe',
                'sideburns, wearing a brown corduroy suit with a turtleneck, vintage living room with a record player, warm film grain'],
    },
    'minimal': {
        'woman': ['hair pulled back in a clean low bun, wearing a plain white tee, white seamless studio background, soft even light, minimalist editorial',
                  'simple straight hair tucked behind the ears, wearing a beige oversized knit, light grey seamless background, soft even light'],
        'man': ['a clean short haircut, wearing a plain white tee, white seamless studio background, soft even light, minimalist editorial',
                'a neat simple haircut, wearing a black crewneck sweater, light grey seamless background, soft even light'],
    },
    'gothic': {
        'woman': ['long straight black hair, wearing a black lace high-neck dress and silver crosses, candlelit cathedral, moody dark light',
                  'dark updo with loose strands, wearing a black velvet corset-style top and a long black coat, gothic church interior with candles, moody'],
        'man': ['wearing a long black coat with silver rings and a black shirt, candlelit cathedral, moody dark light',
                'darker longer hair, wearing a black lace-trim shirt and a velvet blazer, gothic church interior with candles, moody'],
    },
    'sport': {
        'woman': ['a high ponytail, wearing a vintage basketball jersey and a gold chain, stadium lights at night, editorial sports photo',
                  'braided ponytail, wearing a cropped track jacket in team colors, on an empty basketball court at night, editorial sports photo'],
        'man': ['wearing a vintage basketball jersey and a headband, stadium lights at night, editorial sports photo',
                'wearing a zip-up track jacket in team colors and a cap backwards, on an empty basketball court at night, editorial sports photo'],
    },
}


def _key():
    if os.environ.get('HORDE_API_KEY'):
        return os.environ['HORDE_API_KEY'].strip()
    try:
        with open(os.path.join(RAW, 'horde.key'), encoding='utf-8') as f:
            return f.read().strip() or '0000000000'
    except OSError:
        return '0000000000'


HEADERS = {'apikey': _key(), 'Content-Type': 'application/json',
           'Client-Agent': 'vibe-and-volumes-photo-pack:1.2:local', 'User-Agent': 'vibe-and-volumes-photo-pack/1.0'}
_last_call = 0.0


def call(method, path, body=None, timeout=90):
    """One API call, never more than ~1.4 per second overall."""
    global _last_call
    wait = 0.7 - (time.time() - _last_call)
    if wait > 0:
        time.sleep(wait)
    _last_call = time.time()
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, headers=HEADERS, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read() or b'{}')


def log(msg):
    print(time.strftime('%H:%M:%S'), msg, flush=True)


def load_json(path, default):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def save_state(inflight):
    tmp = STATE + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(inflight, f)
    os.replace(tmp, STATE)


# Faces that wear a hijab keep it in every era: styled for the era, never swapped for uncovered hair.
HIJAB_LOOKS = {
    'luxe': 'wearing an elegant champagne silk hijab, a gold sequin evening gown and diamond earrings, in a luxury hotel suite with champagne, warm golden light',
    'y2k': 'wearing a baby pink satin hijab, a metallic silver jacket and tinted rimless sunglasses, glossy lips, early 2000s flash photo, pastel backdrop',
    'grunge': 'wearing a black jersey hijab and an oversized plaid flannel shirt over a faded band t-shirt, in a dim garage band rehearsal room with amps, film grain, candid',
    'noir': 'black and white film noir portrait, wearing a black silk hijab and a black turtleneck, rain on the window behind, dramatic side light, high contrast',
    'futurist': 'wearing a silver metallic hijab and a reflective chrome techwear jacket, in front of neon light strips, cyan and magenta lighting, futuristic stage',
    'western': 'wearing a cream hijab, a suede fringe jacket and a turquoise necklace, on a desert highway at golden hour sunset, warm light',
    'retro': 'wearing a burnt orange printed silk hijab and a wide-collar blouse with gold hoops, wood-paneled recording studio, warm film grain, soul record vibe',
    'minimal': 'wearing a plain white hijab and a white tee, white seamless studio background, soft even light, minimalist editorial',
    'gothic': 'wearing a black lace hijab and a black velvet high-neck dress with silver jewelry, candlelit cathedral, moody dark light',
    'sport': 'wearing a black sports hijab and a vintage basketball jersey with a gold chain, stadium lights at night, editorial sports photo',
}


def h32(s):
    h = 2166136261
    for ch in s:
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
    return h


# --- Faces and masks ---------------------------------------------------------------

def who_of(spec):
    """'30 year old Ghanaian woman' out of the people-pack prompt (gender always named)."""
    m = re.search(r'(\d+) year old ([A-Za-z\- ]+?) (woman|man)\b', spec['prompt'])
    if m:
        return f'{m.group(1)} year old {m.group(2)} {m.group(3)}'
    return f"young {spec['gender']}"


def crop_box(src_w, src_h):
    """The centre crop of the portrait that matches the W:H canvas."""
    ratio = W / H
    nw = round(src_h * ratio)
    if nw <= src_w:
        x = (src_w - nw) // 2
        return (x, 0, x + nw, src_h)
    nh = round(src_w / ratio)
    y = (src_h - nh) // 2
    return (0, y, src_w, y + nh)


def face_in_crop(face, src_w, src_h, box):
    """The face box (cx, cy, h as fractions) moved into the crop's coordinates."""
    cx, cy, fh = face
    x0, y0, x1, y1 = box
    cw, ch = x1 - x0, y1 - y0
    return ((cx * src_w - x0) / cw, (cy * src_h - y0) / ch, fh * src_h / ch)


def ellipse_of(mask_c, scale=1.0):
    """The part kept: mid-forehead to chin, cheek to cheek (hair and ears are repainted)."""
    cx, cy, rx, ry = mask_c
    return cx, cy, rx * scale, ry * scale


def mask_in_crop(mask, src_w, src_h, box):
    """The kept ellipse (cx, cy, rx, ry as fractions of the source) moved into the crop's coordinates."""
    cx, cy, rx, ry = mask
    x0, y0, x1, y1 = box
    cw, ch = x1 - x0, y1 - y0
    return ((cx * src_w - x0) / cw, (cy * src_h - y0) / ch, rx * src_w / cw, ry * src_h / ch)


def mask_img(size, ell, feather=0):
    w, h = size
    cx, cy, rx, ry = ell
    m = Image.new('L', size, 0)
    ImageDraw.Draw(m).ellipse([(cx - rx) * w, (cy - ry) * h, (cx + rx) * w, (cy + ry) * h], fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather)) if feather else m


def prepare(key, cast):
    """(full-res crop, face box and kept ellipse in it, base64 webp with the face opaque and the rest transparent)."""
    face, mask = cast
    src = Image.open(os.path.join(RAW, f'{key}.webp')).convert('RGB')
    box = crop_box(*src.size)
    full = src.crop(box)
    fc = face_in_crop(face, src.width, src.height, box)
    mc = mask_in_crop(mask, src.width, src.height, box)
    small = full.resize((W, H), Image.LANCZOS)
    keep = mask_img((W, H), ellipse_of(mc, 1.0))
    rgba = small.copy()
    rgba.putalpha(keep)
    buf = io.BytesIO()
    rgba.save(buf, 'WEBP', lossless=True)
    return full, (fc, mc), base64.b64encode(buf.getvalue()).decode()


# --- Grades (one per era, over the whole photo) --------------------------------------

def tone(im, shadows, highlights, amount):
    a = np.asarray(im).astype(np.float32) / 255.0
    lum = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2])[..., None]
    tint = np.array(shadows, np.float32) / 255.0 * (1 - lum) + np.array(highlights, np.float32) / 255.0 * lum
    out = a * (1 - amount) + (a * 0.5 + tint * 0.5) * amount
    return Image.fromarray(np.clip(out * 255, 0, 255).astype(np.uint8))


def grain(im, strength, seed=7):
    rng = np.random.default_rng(seed)
    a = np.asarray(im).astype(np.float32)
    return Image.fromarray(np.clip(a + rng.normal(0, strength, a.shape[:2])[..., None], 0, 255).astype(np.uint8))


def lift(im, black):
    """Faded blacks (film)."""
    a = np.asarray(im).astype(np.float32)
    return Image.fromarray(np.clip(black + a * (255 - black) / 255, 0, 255).astype(np.uint8))


def grade(im, look):
    if look == 'noir':
        g = ImageEnhance.Contrast(ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1)).enhance(1.25)
        return grain(g.convert('RGB'), 6)
    if look == 'futurist':
        return ImageEnhance.Contrast(tone(im, (20, 170, 220), (255, 90, 200), 0.45)).enhance(1.1)
    if look == 'grunge':
        return grain(tone(ImageEnhance.Color(im).enhance(0.72), (40, 70, 50), (230, 215, 190), 0.25), 5)
    if look == 'western':
        return tone(ImageEnhance.Color(im).enhance(1.05), (90, 50, 20), (255, 210, 140), 0.25)
    if look == 'luxe':
        return tone(ImageEnhance.Color(im).enhance(1.08), (60, 35, 20), (255, 220, 160), 0.18)
    if look == 'y2k':
        im = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(1.12)).enhance(1.05)
        return tone(im, (60, 80, 160), (255, 235, 245), 0.18)
    if look == 'retro':
        return grain(lift(tone(ImageEnhance.Color(im).enhance(0.85), (90, 50, 30), (255, 215, 160), 0.3), 18), 6)
    if look == 'minimal':
        return ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(0.8)).enhance(1.04)
    if look == 'gothic':
        return tone(ImageEnhance.Color(im).enhance(0.6), (20, 20, 45), (210, 200, 220), 0.3)
    if look == 'sport':
        return ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.15)).enhance(1.1)
    return im


def finish(full, boxes, raw_bytes, look):
    """Paste the original full-res face back over the upscaled result, then grade."""
    _, mc = boxes
    res = Image.open(io.BytesIO(raw_bytes)).convert('RGB').resize(full.size, Image.LANCZOS)
    mask = mask_img(full.size, ellipse_of(mc, 0.92), feather=full.width * 0.022)
    return grade(Image.composite(full, res, mask), look)


# --- The run -------------------------------------------------------------------------

def prompt_for(key, spec, look):
    if 'hijab' in spec['prompt']:
        style = HIJAB_LOOKS[look]
    else:
        takes = LOOKS[look][spec['gender']]
        style = takes[h32(f'{key}:{look}') % len(takes)]
    return f"RAW photo, portrait photo of a {who_of(spec)}, {style}, editorial magazine photo, realistic skin texture, sharp focus"


def submit(job, faces, specs):
    key, look = job['key'], job['look']
    _, _, b64 = prepare(key, faces[key])
    body = {
        'prompt': f"{prompt_for(key, specs[key], look)} ### {NEGATIVE}",
        'params': {'sampler_name': 'k_dpmpp_2m', 'karras': True, 'cfg_scale': 7, 'steps': 30, 'width': W, 'height': H,
                   'denoising_strength': 1.0, 'n': 1, 'seed': str(job['seed']), 'post_processing': ['RealESRGAN_x2plus']},
        'source_image': b64,
        'source_processing': 'inpainting',
        'models': MODELS,
        'nsfw': False, 'censor_nsfw': True, 'r2': True, 'shared': False, 'slow_workers': True, 'trusted_workers': False,
    }
    try:
        res = call('POST', '/generate/async', body)
    except urllib.error.HTTPError as e:
        log(f"submit {key}-{look} HTTP {e.code} {e.read().decode(errors='replace')[:160]}")
        return e.code
    except Exception as e:
        log(f'submit {key}-{look} error {e}')
        return 0
    job.update({'id': res['id'], 'since': time.time(), 'next': time.time() + 30})
    return 200


def rebuild():
    try:
        sys.path.insert(0, HERE)
        import build_artist_pack
        build_artist_pack.main()
        log('artist pack rebuilt')
    except Exception as e:
        log(f'artist pack rebuild failed: {e}')


def remove_task(name):
    """Every look is made: the background task deletes itself (nothing left behind on the PC)."""
    if not name or sys.platform != 'win32':
        return
    import subprocess
    try:
        subprocess.run(['schtasks', '/Delete', '/TN', name, '/F'], capture_output=True, timeout=60,
                       creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        log(f'scheduled task {name} removed')
    except Exception as e:
        log(f'could not remove scheduled task {name}: {e}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--concurrency', type=int, default=16)
    ap.add_argument('--only', default='')
    ap.add_argument('--log', default='')
    ap.add_argument('--remove-task', default='', help='scheduled task to delete once every look is made')
    args = ap.parse_args()
    if args.log:
        f = open(args.log, 'a', encoding='utf-8', buffering=1)
        sys.stdout = f
        sys.stderr = f
    os.makedirs(OUT, exist_ok=True)

    specs = {s['key']: s for s in load_json(os.path.join(HERE, 'people-specs.json'), [])}
    cast = load_json(os.path.join(HERE, 'artist-faces.json'), {})
    masks = cast.get('masks', {})
    faces = {k: (v, masks[k]) for k, v in cast.get('faces', {}).items()
             if k in specs and k in masks and os.path.exists(os.path.join(RAW, f'{k}.webp'))}
    done = lambda k, l: os.path.exists(os.path.join(OUT, f'{k}-{l}.webp'))
    wanted = [(k, l) for l in AESTHETICS for k in sorted(faces)]
    if args.only:
        pick = {tuple(x.split(':')) for x in args.only.split(',')}
        wanted = [w for w in wanted if w in pick]

    inflight = [j for j in load_json(STATE, []) if (j['key'], j['look']) in set(wanted) and not done(j['key'], j['look'])]
    busy = {(j['key'], j['look']) for j in inflight}
    queue = [{'key': k, 'look': l, 'tries': 0, 'seed': 500000 + h32(f'{k}:{l}') % 400000} for k, l in wanted
             if not done(k, l) and (k, l) not in busy]
    log(f'{len(wanted) - len(queue) - len(inflight)} done, {len(inflight)} in flight, {len(queue)} to go')
    if not queue and not inflight:
        if not args.only and all(done(k, l) for k, l in wanted):
            remove_task(args.remove_task)
        return
    backoff_until = 0.0
    made = 0
    cache = {}

    while queue or inflight:
        while queue and len(inflight) < args.concurrency and time.time() >= backoff_until:
            job = queue[0]
            code = submit(job, faces, specs)
            if code == 200:
                queue.pop(0)
                inflight.append(job)
                save_state(inflight)
            else:
                # 429: slow down. 403: the Horde wants kudos up front while it's busy: try later.
                backoff_until = time.time() + (30 if code == 429 else 300 if code == 403 else 60)
                break

        for job in list(inflight):
            if time.time() < job['next']:
                continue
            name = f"{job['key']}-{job['look']}"
            try:
                chk = call('GET', f"/generate/check/{job['id']}")
            except urllib.error.HTTPError as e:
                job['misses'] = job.get('misses', 0) + 1
                if e.code == 404 and job['misses'] >= 3:
                    log(f'{name} expired on the Horde; resubmitting')
                    inflight.remove(job)
                    queue.insert(0, {k: job[k] for k in ('key', 'look', 'tries', 'seed')})
                    save_state(inflight)
                else:
                    job['next'] = time.time() + 90
                continue
            except Exception:
                job['next'] = time.time() + 90
                continue
            job['misses'] = 0
            timed_out = time.time() - job['since'] > JOB_TIMEOUT and not chk.get('done')
            if chk.get('faulted') or timed_out:
                try:
                    call('DELETE', f"/generate/status/{job['id']}")
                except Exception:
                    pass
                inflight.remove(job)
                if job['tries'] + 1 < MAX_TRIES:
                    queue.insert(0, {'key': job['key'], 'look': job['look'], 'tries': job['tries'] + 1, 'seed': random.randrange(1, 2**31 - 1)})
                log(f'{name} faulted/timed out (try {job["tries"] + 1})')
                save_state(inflight)
                continue
            if not chk.get('done'):
                job['pos'] = chk.get('queue_position') or 0
                job['next'] = time.time() + min(120, max(15, chk.get('wait_time') or 45))
                continue
            try:
                st = call('GET', f"/generate/status/{job['id']}", timeout=90)
                gen = (st.get('generations') or [None])[0]
            except Exception as e:
                log(f'{name} status error {e}')
                job['next'] = time.time() + 30
                continue
            inflight.remove(job)
            if not gen or gen.get('censored'):
                log(f'{name} censored or empty; new seed')
                if job['tries'] + 1 < MAX_TRIES:
                    queue.insert(0, {'key': job['key'], 'look': job['look'], 'tries': job['tries'] + 1, 'seed': random.randrange(1, 2**31 - 1)})
                save_state(inflight)
                continue
            try:
                req = urllib.request.Request(gen['img'], headers={'User-Agent': HEADERS['User-Agent']})
                data = urllib.request.urlopen(req, timeout=120).read()
                if job['key'] not in cache:
                    cache.clear()
                    cache[job['key']] = prepare(job['key'], faces[job['key']])
                full, boxes, _ = cache[job['key']]
                fc = boxes[0]
                out = finish(full, boxes, data, job['look'])
                out.save(os.path.join(OUT, f'{name}.webp'), 'WEBP', quality=90, method=6)
                with open(os.path.join(OUT, f'{name}.json'), 'w', encoding='utf-8') as f:
                    json.dump({'face': [round(v, 4) for v in fc], 'model': gen.get('model'), 'worker': gen.get('worker_name'),
                               'seed': gen.get('seed', job['seed']), 'secs': round(time.time() - job['since'])}, f)
            except Exception as e:
                log(f'{name} download/finish failed {e}; resubmitting')
                queue.insert(0, {k: job[k] for k in ('key', 'look', 'tries', 'seed')})
                save_state(inflight)
                continue
            save_state(inflight)
            made += 1
            total = sum(1 for k, l in wanted if done(k, l))
            log(f"{name} done in {round(time.time() - job['since'])}s via {gen.get('model')} ({total}/{len(wanted)})")
            if made % REBUILD_EVERY == 0:
                rebuild()

        if time.time() - globals().get('_last_status', 0) > 600:
            globals()['_last_status'] = time.time()
            poss = sorted(j.get('pos', -1) for j in inflight)
            log(f"status: {sum(1 for k, l in wanted if done(k, l))} done, {len(inflight)} in flight (queue {poss[:2]}..{poss[-2:]}), {len(queue)} waiting")
        time.sleep(2)

    log('all done')
    rebuild()
    # Looks that gave up after every retry stay missing; the task keeps them for the next logon.
    if not args.only and all(done(k, l) for k, l in wanted):
        remove_task(args.remove_task)


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(130)
