"""Generate the forward ledger. Run from the repository root with Python 3.12."""
import csv
import gzip
import io
import json
import math
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen

PUBLIC = Path('public')
LEDGER = PUBLIC / 'forward.json'
RULES = json.loads((PUBLIC / 'rules.json').read_text())
MARKETS = {'S&P 500 price': 'SP500', 'Nasdaq Composite price': 'NASDAQCOM'}
SOURCES = {
    'CPI': 'https://www.bls.gov/bls/news-release/cpi.htm',
    'Jobs': 'https://www.bls.gov/bls/news-release/empsit.htm',
    'Fed': 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm'
}


def get(url):
    request = Request(url, headers={'User-Agent': 'MarketSpace Research (https://github.com/amiddlebrook/MarketSpace)'})
    with urlopen(request, timeout=25) as response:
        return response.read().decode('utf-8-sig', errors='replace')


def releases(label, html):
    if label == 'Fed':
        matches = re.findall(r'monetary(\d{8})a(?:1)?\.(?:htm|pdf)', html, re.I)
        fmt = '%Y%m%d'
    else:
        slug = 'cpi' if label == 'CPI' else 'empsit'
        matches = re.findall(slug + r'_(\d{8})\.(?:htm|pdf)', html, re.I)
        fmt = '%m%d%Y'
    if not matches:
        raise ValueError('No release links')
    return {datetime.strptime(value, fmt).date().isoformat() for value in matches}


def prices(text):
    values = {}
    for row in list(csv.reader(io.StringIO(text)))[1:]:
        if len(row) == 2 and row[1] not in ('', '.'):
            date, value = row
            datetime.strptime(date, '%Y-%m-%d')
            price = float(value)
            if not math.isfinite(price) or price <= 0:
                raise ValueError('Invalid close')
            values[date] = price
    if not values:
        raise ValueError('No observations')
    return values


def conditions(prev, close, names):
    import swisseph as swe
    bodies = 'Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto'.split()
    signs = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split()
    phases = ['New Moon','Waxing crescent','First quarter','Waxing gibbous','Full Moon','Waning gibbous','Last quarter','Waning crescent']
    aspects = {'conjunction':0,'sextile':60,'square':90,'trine':120,'opposition':180}
    jd = close.timestamp()/86400 + 2440587.5
    start = prev.timestamp()/86400 + 2440587.5
    state = {b:swe.calc_ut(jd, i, swe.FLG_MOSEPH | swe.FLG_SPEED)[0] for i,b in enumerate(bodies)}
    active = {phases[int(((state['Moon'][0]-state['Sun'][0]+22.5)%360)//45)]}
    for label in names:
        parts = label.split()
        if label in phases:
            continue
        a, kind = parts[:2]
        if kind == 'eclipse':
            fun = swe.sol_eclipse_when_glob if a == 'Solar' else swe.lun_eclipse_when
            match = start < fun(start, swe.FLG_MOSEPH)[1][0] <= jd
        elif kind == 'in':
            match = signs[int(state[a][0]//30)] == parts[2]
        elif kind in ('direct','retrograde'):
            match = (state[a][3] >= 0) == (kind == 'direct')
        else:
            angle = abs((state[a][0]-state[parts[2]][0]+180)%360-180)
            match = abs(angle-aspects[kind]) <= 3
        if match:
            active.add(label)
    for basket, members in RULES.items():
        if active.intersection(members):
            active.add(basket)
    return sorted(active)


def settle(rows, market, values, now):
    for row in rows:
        if market in row['results'] or datetime.fromisoformat(row['close']) >= now:
            continue
        before, after = values.get(row['prior'][:10]), values.get(row['date'])
        if before and after:
            row['results'][market] = {'up': after > before, 'large': abs(after / before - 1) >= .01-1e-12}


def cycle_tags(index):
    octave = [0,0,1,1,2,3,3,4,4,5,5,6][index % 12]
    phase = int((index / ((1+math.sqrt(5))/2) % 1)*8)
    return [f'cycle-{n}-{index%n}' for n in (7,9,10)] + [
        f'inner-{index%6}', f'triad-{index%3}', f'octave-{octave}', f'phi-{phase}']


def main():
    from sky import sky_tags
    import exchange_calendars as ec
    archive = json.loads(gzip.decompress((PUBLIC/'archive.bin').read_bytes()))
    ledger = json.loads(LEDGER.read_text())
    if ledger['rules'] != RULES:
        raise ValueError('Frozen basket membership changed. Start a new study.')
    rows = ledger['rows']
    now = datetime.now(timezone.utc)
    cal = ec.get_calendar('XNYS')
    def schedule(day):
        return cal.schedule.loc[day:(datetime.fromisoformat(day)+timedelta(days=20)).date().isoformat(), 'close']
    # Confirm the phase convention against the archive before issuing calls.
    past = schedule('2026-12-07')
    for date, close in past.items():
        day = str(date.date())
        if day <= '2026-12-07' or day > '2026-12-18':
            continue
        i = archive['dates'].index(day)
        actual = conditions(past.shift().loc[date], close, archive['g'])
        expected = {k for k,v in archive['g'].items() if i in v}
        if expected != set(actual)-set(RULES):
            raise ValueError('Calendar check failed on '+day+': '+str(expected.symmetric_difference(set(actual)-set(RULES))))
    closes = list(schedule((now-timedelta(days=3)).date().isoformat()))
    known = {row['date'] for row in rows}
    for prior, close in zip(closes, closes[1:]):
        day = close.date().isoformat()
        if prior <= now or day in known or day <= '2026-12-18':
            continue
        index = len(archive['dates']) + len(cal.sessions_in_range('2026-12-21',day)) - 1
        positions = cycle_tags(index)
        rows.append({'date':day,'issued':now.isoformat(),'prior':prior.isoformat(),'close':close.isoformat(),
                     'active':conditions(prior,close,archive['g'])+positions+sky_tags(close),'events':[],'results':{}})
    rows.sort(key=lambda row:row['date'])
    status = {}
    for market, series in MARKETS.items():
        try:
            values = prices(get('https://fred.stlouisfed.org/graph/fredgraph.csv?id='+series+'&cosd=2026-12-18'))
            settle(rows, market, values, now)
            status[market] = 'through '+max(values)
        except Exception as error:
            print(market, type(error).__name__)
            status[market] = 'unavailable'
    for name, url in SOURCES.items():
        try:
            published = releases(name, get(url))
            for row in rows:
                if row['date'] in published and name not in row['events'] and datetime.fromisoformat(row['close']) <= now:
                    row['events'].append(name)
            status[name] = 'latest link '+max(published)
        except Exception as error:
            print(name, type(error).__name__)
            status[name] = 'unavailable'
    ledger.update(checked=now.isoformat(), sources=status)
    LEDGER.write_text(json.dumps(ledger, indent=2)+'\n')


if __name__ == '__main__':
    main()
