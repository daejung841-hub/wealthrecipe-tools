# 모음표 금리 빈칸 채우기 — fin-daily 워크플로에서 금융지표 갱신 다음에 돈다(12/21, 대표님 "전세대출도 자동").
# 하는 일: 한국은행 ECOS 121Y006(예금은행 대출금리, 신규취급액)에서
#   전세자금대출 BECBLA03041 · 주택담보대출 BECBLA0302 를 받아,
#   market-analysis/data/모음표_화면용.csv 에서 그 달 칸이 "비어 있는" 줄에만 값을 넣는다.
#   - 전세대출금리(%) + 출처 + 스프레드1(전환율_KB − 전세대출, 표시 '공식 금리')
#   - 주담대금리(%) + 스프레드2(전환율_KB − 주담대)
#   이미 값이 있는 칸은 절대 바꾸지 않는다. 새로 채울 칸이 없으면 파일을 쓰지 않는다.
# 실패(키 없음·받기 실패·값 이상)면 파일을 그대로 두고 종료 코드 0 + 안내만 남긴다(금융지표 갱신 커밋을 막지 않음).
import csv, io, json, os, re, sys, urllib.request

P = sys.argv[1] if len(sys.argv) > 1 else 'market-analysis/data/모음표_화면용.csv'
KEY = os.environ.get('ECOS_KEY', '').strip()
SRC_JS = 'ECOS 전세자금대출(121Y006 BECBLA03041)'
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass


def mask(s):
    return s.replace(KEY, '***') if KEY else s


def ecos(item, start, end):
    url = f'https://ecos.bok.or.kr/api/StatisticSearch/{KEY}/json/kr/1/100/121Y006/M/{start}/{end}/{item}'
    body = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'wealthrecipe-fin-daily'}), timeout=60).read().decode('utf-8')
    rows = json.loads(body).get('StatisticSearch', {}).get('row', [])
    out = {}
    for r in rows:
        t, v = r.get('TIME', ''), r.get('DATA_VALUE', '')
        if re.fullmatch(r'\d{6}', t) and v not in ('', None):
            x = float(v)
            if not 0.5 <= x <= 20:
                raise ValueError(f'{item} {t}: 값이 이상함 {v}')
            out[t] = round(x, 2)
    return out


def fnum(s):
    try:
        return float(s)
    except (TypeError, ValueError):
        return None


def main():
    if not KEY:
        print('모음표 금리: ECOS_KEY 없음 — 건너뜀')
        return 0
    raw = open(P, 'rb').read()
    text = raw.decode('utf-8-sig')
    bom = raw.startswith(b'\xef\xbb\xbf')
    rows = list(csv.reader(io.StringIO(text, newline='')))
    h = rows[0]
    ix = {n: i for i, n in enumerate(h)}
    need = ['연월', '전환율_KB(%)', '전세대출금리(%)', '전세대출금리_출처', '주담대금리(%)',
            '스프레드1_KB전환율−전세대출(%p)', '스프레드1_표시', '스프레드2_KB전환율−주담대(%p)']
    miss = [n for n in need if n not in ix]
    if miss:
        print('모음표 금리: 칸 이름이 바뀜', miss, '— 건너뜀')
        return 0
    # 마지막으로 값이 있는 달 "뒤"의 빈칸만 채움(옛 달의 빈칸은 일부러 비워 둔 것일 수 있어 건드리지 않음)
    last_js = max((r[ix['연월']] for r in rows[1:] if r[ix['전세대출금리(%)']] != ''), default='000000')
    last_mo = max((r[ix['연월']] for r in rows[1:] if r[ix['주담대금리(%)']] != ''), default='000000')
    blank_js = sorted({r[ix['연월']] for r in rows[1:] if r[ix['전세대출금리(%)']] == '' and r[ix['연월']] > last_js})
    blank_mo = sorted({r[ix['연월']] for r in rows[1:] if r[ix['주담대금리(%)']] == '' and r[ix['연월']] > last_mo})
    want = sorted(set(blank_js + blank_mo))
    if not want:
        print('모음표 금리: 빈칸 없음')
        return 0
    try:
        js = ecos('BECBLA03041', want[0], want[-1])
        mo = ecos('BECBLA0302', want[0], want[-1])
    except Exception as e:
        print('모음표 금리: 받기 실패 — 파일 그대로', mask(f'{type(e).__name__}: {e}'))
        return 0
    filled = {}
    for r in rows[1:]:
        t = r[ix['연월']]
        kb = fnum(r[ix['전환율_KB(%)']])
        if t in blank_js and r[ix['전세대출금리(%)']] == '' and t in js:
            r[ix['전세대출금리(%)']] = f'{js[t]:g}'
            r[ix['전세대출금리_출처']] = SRC_JS
            if kb is not None and r[ix['스프레드1_KB전환율−전세대출(%p)']] == '':
                r[ix['스프레드1_KB전환율−전세대출(%p)']] = f'{round(kb - js[t], 3):g}'
                if r[ix['스프레드1_표시']] == '':
                    r[ix['스프레드1_표시']] = '공식 금리'
            filled.setdefault('전세대출', set()).add(t)
        if t in blank_mo and r[ix['주담대금리(%)']] == '' and t in mo:
            r[ix['주담대금리(%)']] = f'{mo[t]:g}'
            if kb is not None and r[ix['스프레드2_KB전환율−주담대(%p)']] == '':
                r[ix['스프레드2_KB전환율−주담대(%p)']] = f'{round(kb - mo[t], 3):g}'
            filled.setdefault('주담대', set()).add(t)
    if not filled:
        print('모음표 금리: 새로 나온 달 없음(빈 달', ','.join(want[-3:]), ')')
        return 0
    buf = io.StringIO(newline='')
    w = csv.writer(buf, lineterminator='\r\n' if '\r\n' in text else '\n')
    w.writerows(rows)
    out = buf.getvalue().encode('utf-8')
    if bom:
        out = b'\xef\xbb\xbf' + out
    tmp = P + '.tmp'
    open(tmp, 'wb').write(out)
    os.replace(tmp, P)
    print('모음표 금리 채움:', '; '.join(f'{k} {",".join(sorted(v))}' for k, v in filled.items()))
    return 0


if __name__ == '__main__':
    sys.exit(main())
