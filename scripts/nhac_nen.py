"""Nhạc nền của tập: bài mặc định, bài chọn trong Studio và cách nối khi phim dài hơn bài. © 2026 MrDee."""
import hashlib
import json
import os
from pathlib import Path


def mac_dinh(folder, series):
    """Bài nhạc mặc định của dự án, khai trong cau-hinh.json: {"nhac": {"giai-thich": {"file": "tai-nguyen/nhac/nen.mp3"}}}."""
    folder = Path(folder).resolve()
    root = folder.parents[1]
    config = root / 'cau-hinh.json'
    if not config.is_file():
        return {}
    music = json.loads(config.read_text('utf-8-sig')).get('nhac', {}).get(series)
    if not music:
        return {}
    return {**music, 'file': Path(os.path.relpath(root / music['file'], folder)).as_posix()}


def nhac_studio(folder, plan, requested):
    """Bài chọn trong Studio thắng bài ghi trong tron-am.json. Không chọn gì thì dùng bài mặc định của dự án."""
    override = (plan or {}).get('music11')
    if not override or not plan.get('v11'):
        return requested if requested.get('file') else {**mac_dinh(folder, (plan or {}).get('series')), **requested}
    path = (Path(folder) / override['file']).resolve()
    if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != override['sha256']:
        raise ValueError('Nhạc đã đổi sau khi lập timeline, cần kiểm tra lại.')
    return {**override, 'bat_dau': 0, 'lap_tu': 0, 'noi_cheo_giay': 1.5, 'nhac_studio': True}


def noi_nhac(track, samples, rate, music):
    """Keep the original clock for short episodes. Crossfade before the MP3's quiet tail."""
    import numpy as np
    if music.get('nhac_studio'):
        # Skip only the quiet padding at the edges. Keep pauses within the composition.
        if not len(track):
            raise ValueError('Tệp nhạc trống')
        active = np.max(np.abs(track), axis=1) > .0003
        if not active.any():
            raise ValueError('Không có âm thanh trong bài đã chọn')
        start = max(0, int(active.argmax()) - round(.02 * rate))
        stop = min(len(track), len(active) - int(active[::-1].argmax()) + round(.025 * rate))
        track = track[start:stop]
    if samples <= len(track):
        return track[:samples].copy()
    restart = round(music['lap_tu'] * rate)
    overlap = round(music['noi_cheo_giay'] * rate)
    end = len(track)
    overlap = min(overlap, end // 5)
    if not (0 <= restart and overlap > 1 and end - restart > 2 * overlap):
        raise ValueError('Mốc nối nhạc không hợp lệ')
    fade = np.linspace(0, np.pi / 2, overlap, dtype=np.float32)[:, None]
    out = np.empty((samples, track.shape[1]), dtype=track.dtype)
    out[:end] = track[:end]
    cursor = end
    while cursor < samples:
        start = cursor - overlap
        stop = min(samples, start + end - restart)
        out[start:cursor] *= np.cos(fade)
        out[start:cursor] += track[restart:restart+overlap] * np.sin(fade)
        out[cursor:stop] = track[restart+overlap:restart+stop-start]
        cursor = stop
    return out
