// K팝 공연 노래 「달려 달려 경복궁」: 빠르기, 안무 순서, 가사가 나오는 자리. 곡을 바꾸면 이 파일을 다시 맞춘다
export const BPM = 128.32, T0 = .40, LEN = 124.72, BAR = 240 / BPM, bar = k => T0 + k * BAR; // T0: 첫 박의 시각
// 한 칸이 한 마디(네 박). 글자는 show.js의 자세 이름, -는 앞 자세를 이어 간다. r 달리기, b 자전거, e 처마
const CH = 'rRrR bBbB c-Pw o-e- rRrR bBbj wWo- h-p-';
export const SEQ = ['n-w- n-W- w-W- h-p- o-h- w-W- hphP gGtt', 'pcgG bBbB e-o- rRrR gGPC gGtt', 'kKkK gGsj p-P- gGtt', 'w-W- o-h- w-W- s-sj', CH, 'hphP gGtt hphP kKsj', 'kKkK cpCP gGtt s-oj', 'w-W- o-n- w-W- n-h-', 'o-h- e--- w-W- pPpj', CH, 'hphP gGtt hphP bBbj', 'rRrR bBbB wWo- e-h-', 'gGgG hphP gGtt o-e- p---'].join('').replace(/ /g, '').split('').map((c, i, a) => { while (c === '-') c = a[--i]; return c; });
export const PLAN = [0, 0, 1, 1, 0, 0, 2, 2, 3, 3, 0, 1, 1, 2, 2, 0, 3, 1, 0, 1, 1, 2, 0, 1, 1, 2, 2, 3, 0, 1, 1, 0, 0, 0]; // 두 마디마다 대형
export const WAVE = [[0, 24], [72, 84], [152, 168]]; // 한 사람씩 물결처럼 늦게 움직이는 박
// [시작 마디, 끝 마디, 가사, 영어 뜻]. 자리는 소리를 분석해 찾은 값이다. 후렴(22~34, 46~54)과 3절·브리지(38~46)는 확실하고, 앞부분(0~22)은 반주가 바뀌는 자리로 추정했다
export const LYRICS = [
  [6, 7, 'Oh-oh-oh, ride through time', ''], [7, 8, 'Oh-oh-oh, 준비됐지? Ride!', 'Oh-oh-oh, are you ready? Ride!'],
  [8, 9, '화면을 톡, 눈앞엔 광화문', 'One tap, and Gwanghwamun stands before me'], [9, 10, '페달 위에 가볍게 발을 올려', 'Lightly I set my foot on the pedal'], [10, 11, '세 개의 무지개문 그 사이로', 'Through the three arched gates'], [11, 12.4, '바람보다 내가 먼저 달려', 'I ride ahead of the wind'],
  [13.9, 15, '육조거리 straight, 속도를 올려', 'Straight down Yukjo Street, picking up speed'], [15, 16, '낮은 턱쯤은 jump, 가뿐히 넘어', 'Jump the low steps, light and easy'], [16, 17, '한 번 누르면 조선, 다시 누르면 서울', 'One press for Joseon, one more for Seoul'], [17, 18, '백 년을 건너는 데 일 초면 충분해', 'One second is enough to cross a hundred years'],
  [18, 20, '해가 지면 깨어나는 밤', 'The night wakes when the sun goes down'], [20, 22, '경회루 물결 위로 불빛이 번져가', 'Lights spread over the water at Gyeonghoeru'],
  [22, 23, '달려 달려 경복궁', 'Ride, ride, Gyeongbokgung'], [23, 24, 'Ride, ride, ride through time', ''], [24, 25, '어제와 오늘 사이로', 'Between yesterday and today'], [25, 26, '두 바퀴로 그리는 line', 'A line drawn on two wheels'], [26, 27, '달려 달려 경복궁', 'Ride, ride, Gyeongbokgung'], [27, 28, 'Ride, ride, feel alive', ''], [28, 29, '오래된 이야기가', 'An old, old story'], [29, 30, '지금 내 앞에 shine', 'Shines in front of me now'],
  [30, 32, 'Oh-oh-oh, ride through time', ''], [32, 34, 'Oh-oh-oh, 경복궁, ride!', 'Oh-oh-oh, Gyeongbokgung, ride!'],
  [38, 39, '근정전 앞마당에 멈춰 서면', 'When I stop in the court of Geunjeongjeon'], [39, 40, '돌 하나도 말을 걸어와', 'Even a single stone speaks to me'], [40, 41, '붉은 기둥 사이 스며든 햇살', 'Sunlight slips between the red pillars'], [41, 42, '이 순간을 가득 담아가', 'I take this whole moment with me'],
  [42, 43, '이제 하늘로, 드론을 띄워', 'Now to the sky, send up the drone'], [43, 44, '기와지붕 너머 북악산까지', 'Over the tiled roofs to Bugaksan'], [44, 45, '수백 년의 꿈이 내려다보여', 'Centuries of dreams lie below'], [45, 46, 'Three, two, one, 다시 달려!', 'Three, two, one, ride again!'],
  [46, 47, '달려 달려 경복궁', 'Ride, ride, Gyeongbokgung'], [47, 48, 'Ride, ride, ride through time', ''], [48, 49, '어제와 오늘 사이로', 'Between yesterday and today'], [49, 50, '두 바퀴로 그리는 line', 'A line drawn on two wheels'], [50, 51, '달려 달려 경복궁', 'Ride, ride, Gyeongbokgung'], [51, 52, 'Ride, ride, feel alive', ''], [52, 53, '너도 여기로 와 봐', 'Come over here too'], [53, 54, '함께 시간을 ride', "Let's ride through time together"],
  [54, 58, 'Oh-oh-oh, ride through time', ''], [62.9, 66, '경복궁에서 만나!', 'See you at Gyeongbokgung!'] ];
export const lineAt = t => { const b = (t - T0) / BAR; return LYRICS.findIndex(l => b >= l[0] - .06 && b < l[1] - .06); };
