"""Compute apparent geocentric directions, then classify with IAU boundaries."""
import json, gzip
from pathlib import Path
from functools import lru_cache
from skyfield.api import Loader, load_constellation_map, load_constellation_names
from skyfield_data import get_skyfield_data_path

BODIES = 'Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto'.split()

@lru_cache(maxsize=1)
def instruments():
    loader = Loader(get_skyfield_data_path(), expire=False)
    return (loader.timescale(builtin=True), loader('de421.bsp'),
            load_constellation_map(), dict(load_constellation_names()))

def locate(closes):
    ts, eph, classify, names = instruments()
    t = ts.from_datetimes(closes)
    earth = eph['earth'].at(t)
    result = {}
    for i, name in enumerate(BODIES):
        target = name if i < 5 else name + ' barycenter'
        apparent = earth.observe(eph[target]).apparent()
        ra, dec, _ = apparent.radec()
        result[name] = [[names[str(abbr)], round(float(a),5), round(float(b),5)]
                        for abbr,a,b in zip(classify(apparent),ra.degrees,dec.degrees)]
    return result

def sky_tags(close):
    return [body+' · '+values[0][0] for body,values in locate([close.to_pydatetime()]).items()]

if __name__=='__main__':
    import exchange_calendars as ec
    archive = json.loads(gzip.decompress(Path('public/archive.bin').read_bytes()))
    dates = archive['dates']
    cal = ec.get_calendar('XNYS',start='1976-12-17',end='2026-12-18')
    closes = cal.schedule.loc[dates,'close'].dt.to_pydatetime().tolist()
    assert all(c.date().isoformat()==d for c,d in zip(closes,dates))
    values = locate(closes)
    assert len(dates)==12604 and all(len(v)==len(dates) for v in values.values())
    for d, sign in [('2024-04-08','Pisces'),('2024-12-06','Ophiuchus')]:
        assert values['Sun'][dates.index(d)][0]==sign
    assert sky_tags(cal.schedule.loc[dates[-1],'close'])==[b+' · '+v[-1][0] for b,v in values.items()]
    print('Verified',len(dates)*len(values),'positions. April eclipse and December Ophiuchus checks passed.')
    payload={'days':dates,'utc':[v.strftime('%H:%M') for v in closes],'positions':values}
    Path('public/sky.bin').write_bytes(gzip.compress(json.dumps(payload,separators=(',',':')).encode(),mtime=0))
