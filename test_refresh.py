from refresh import prices, releases, settle, datetime, timezone

assert releases('CPI','/news.release/archives/cpi_01082027.htm') == {'2027-01-08'}
assert releases('Jobs','empsit_01082027.pdf') == {'2027-01-08'}
assert releases('Fed','monetary20270108a.htm') == {'2027-01-08'}
values = prices('DATE,PRICE\n2027-01-06,.\n2027-01-07,100\n2027-01-08,101\n')
row = dict(prior='2027-01-07T21:00:00+00:00', close='2027-01-08T21:00:00+00:00', date='2027-01-08', results={})
settle([row], 'm', values, datetime(2027,1,8,tzinfo=timezone.utc))
assert not row['results']
now = datetime(2027,1,9,tzinfo=timezone.utc)
settle([row],'m',{},now)
assert not row['results']
settle([row],'m',values,now)
assert row['results']['m'] == dict(up=True,large=True)
settle([row],'m',{'2027-01-07':100,'2027-01-08':98},now)
assert row['results']['m']['up']
print('Release parsing, pending data and immutable settlement passed.')
from refresh import cycle_tags
assert cycle_tags(0)[-4:] == ['inner-0','triad-0','octave-0','phi-0']
assert cycle_tags(4)[-4:] == ['inner-4','triad-1','octave-2','phi-3']
