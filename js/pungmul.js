// 사물놀이 노래 「경복궁 한 바퀴」: 마디 시각, 장단, 가사가 나오는 자리. 곡을 바꾸면 이 파일을 다시 맞춘다
// 사람이 치는 듯 빠르기가 조금씩 흔들리는 곡이라, 마디마다 시작 시각을 재어 둔다(첫 마디 0.045초, 다음은 마디 길이 ms)
const D = [2040,2050,2069,2094,2106,2104,2088,2076,2070,2064,2067,2076,2092,2102,2107,2107,2109,2112,2115,2118,2115,2112,2105,2103,2103,2106,2095,2090,2084,2088,2095,2097,2096,2094,2092,2093,2097,2102,2103,2104,2104,2109,2115,2113,2106,2095,2092,2092,2092,2095,2099,2100,2101,2099,2097,2097,2096,2095,2091,2093,2091,2095,2099,2099,2100,2095,2092,2092,2092,2093,2091,2090,2089], T = [0.045]; for (const d of D) T.push(T[T.length - 1] + d / 1000);
export const LEN = 152.4, bar = k => { const i = Math.min(D.length - 1, Math.max(0, Math.floor(k))); return T[i] + (k - i) * D[i] / 1000; };
export const barAt = t => { let a = 0, b = D.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (T[m] <= t) a = m; else b = m - 1; } return Math.max(0, a + (t - T[a]) / D[a] * 1000); };
// 대목(시작 마디). 후렴 20·52, 풍물 마당 44, 끝 외침 60, 자진 마무리 64
export const HIT = [46, 50, 60, 62], ROLL = [47, 51], SOFT = [[4, 8], [18, 20], [42, 44], [58, 59]];
// 치는 자리(박): 꽹과리, 징, 장구 왼손·오른손, 북. 셋째 칸은 세기
export const hits = { kk: [], jing: [], jl: [], jr: [], buk: [] };
for (let k = 0; k < 73; k++) {
  const put = (n, L) => { for (const [s, v] of L) hits[n].push([k * 4 + s, v]); }, soft = SOFT.some(([a, b]) => k >= a && k < b);
  if (HIT.includes(k)) { for (const n of ['kk', 'jl', 'jr', 'buk']) put(n, [[0, 1], [1, 1], [2, 1], [3, .9], [3.5, 1]]); put('jing', [[0, 1], [2, 1], [3.5, 1]]); continue; }        // 덩 덩 쿵따 쿵
  if (ROLL.includes(k)) { const L = []; for (let b = 0; b < 4; b++) L.push([b, .8], [b + .5, 1], [b + .82, .6]); put('kk', L); put('jr', L); put('jl', [[0, 1], [1, .8], [2, 1], [3, .8]]); put('buk', [[0, 1], [2, .9]]); put('jing', [[0, 1]]); continue; }   // 갠지갠지
  if (k === 72) { for (const n in hits) put(n, [[0, 1]]); break; }
  put('jing', [[0, 1]]); put('buk', soft ? [[0, .8], [2, .6]] : [[0, 1], [1.5, .6], [2, .8], [3.5, .7]]);
  put('kk', soft ? [[0, .7], [2, .6]] : k >= 64 ? [[0, 1], [.5, .6], [1, .9], [1.5, .6], [2, 1], [2.5, .6], [3, .9], [3.5, .6]] : [[0, 1], [.82, .5], [1, .8], [2, .9], [2.82, .5], [3, .8], [3.5, .5]]);
  put('jl', soft ? [[0, .7], [2, .7]] : [[0, 1], [1, .7], [2, .9], [3, .7]]); put('jr', soft ? [[1, .5], [3, .5]] : [[.5, .7], [1.5, .8], [2.5, .7], [3.5, .8]]);
}
// [시작 마디, 끝 마디, 가사, 영어 뜻]
export const LYRICS = [
  [3.62, 6, "얼씨구 조쿠나~", "Eolssigu, how good it is!"],
  [6, 8.15, "문 열어라, 손님 오신다!", "Open the gate, our guests are here!"],
  [11.05, 12, "얼쑤!", "Eolssu!"],
  [12, 14.02, "육조거리 너른 길에 자전거가 나간다", "Down wide Yukjo Street a bicycle sets out"],
  [14.02, 16.02, "광화문 무지개문 바람 타고 지난다", "Through Gwanghwamun's arch it rides the wind"],
  [16.02, 18.02, "흥례문 지나서 영제교를 건너니", "Past Heungnyemun and over the Yeongjegyo bridge"],
  [18.02, 20, "근정전 너른 마당 어서 오라 부른다", "The wide court of Geunjeongjeon calls us in"],
  [20, 21, "돌아라 (돌아라!)", "Turn, turn! (Turn, turn!)"],
  [21, 22, "한 바퀴 (한 바퀴!)", "Once around! (Once around!)"],
  [22, 23, "달려라 (달려라!)", "Ride on! (Ride on!)"],
  [23, 24, "경복궁 (경복궁!)", "Gyeongbokgung! (Gyeongbokgung!)"],
  [24, 26.1, "두 바퀴로 놀아 보자", "Come and play on two wheels"],
  [26.1, 28, "얼씨구 좋다!", "Eolssigu, so good!"],
  [28, 30.05, "톡 하고 누르면 조선 땅이요", "One tap and you stand in Joseon"],
  [30.05, 31.88, "또 한 번 누르면 서울이로다", "One tap more and you are in Seoul"],
  [31.88, 34, "낮은 턱 만나면 폴짝 뛰고", "Meet a low step and hop right over"],
  [34, 36, "길을 모르거든 지도를 펴라", "If you lose your way, open the map"],
  [36, 38, "해를 재우고 밤을 부르니", "Put the sun to sleep and call the night"],
  [38, 40, "경회루 불빛이 물 위에 논다", "Lights of Gyeonghoeru play on the water"],
  [40, 41, "드론을 띄워라", "Send up the drone"],
  [41, 42, "지붕을 넘어라", "Over the rooftops"],
  [42, 44, "북악산 아래로 궁궐이 다 보인다", "All the palace lies below Bugaksan"],
  [44, 46.05, "갠지갠지 갠지갠지, 풍물패 나온다", "Gaenji-gaenji, here come the players"],
  [46.05, 47.2, "덩 덩 쿵따 쿵!", "Deong, deong, kung-tta kung!"],
  [48, 50.02, "갠지갠지 갠지갠지, 상모가 돈다", "Gaenji-gaenji, the ribbons spin"],
  [50.02, 51.3, "덩 덩 쿵따 쿵!", "Deong, deong, kung-tta kung!"],
  [52, 53, "돌아라 (돌아라!)", "Turn, turn! (Turn, turn!)"],
  [53, 54, "한 바퀴 (한 바퀴!)", "Once around! (Once around!)"],
  [54, 55, "달려라 (달려라!)", "Ride on! (Ride on!)"],
  [55, 56, "경복궁 (경복궁!)", "Gyeongbokgung! (Gyeongbokgung!)"],
  [56, 58.08, "너도 나도 놀러 오소", "Come and play, one and all"],
  [58.08, 60, "얼씨구 좋다!", "Eolssigu, so good!"],
  [60.03, 61.2, "덩 덩 쿵따 쿵!", "Deong, deong, kung-tta kung!"],
  [62.03, 63.08, "덩 덩 쿵따 쿵!", "Deong, deong, kung-tta kung!"],
  [63.08, 64.3, "경복궁에서 만나세!", "Meet us at Gyeongbokgung!"],
  [64.3, 67.8, "얼쑤!", "Eolssu!"] ];
export const lineAt = t => { const b = barAt(t); return LYRICS.findIndex(l => b >= l[0] - .05 && b < l[1] - .05); };
