// make-figs.js — ブログ記事の図解(作戦ボード風のSVG)を作る。node blog/img/make-figs.js
// 中身は記事の表・例題の数字だけを使う。図を足すときは FIGS に1つ追加し、記事に <figure> を入れる。
const fs = require('fs'), path = require('path');
const TINT = { teal:'#19645F', leather:'#684A2A', gold:'#7B5C08', navy:'#273D6B', purple:'#573E79', orange:'#A54219', turf:'#27683D', clay:'#944922', sky:'#225B8A', red:'#B8322A' };
const CH = '#F7F5EE', YE = '#F3D36B', MU = 'rgba(247,245,238,.62)', BALL = '#D2382F', PAPER = '#FBFAF6', INK = '#2A2622';
const FONT = "'Zen Maru Gothic','Hiragino Maru Gothic ProN','BIZ UDPGothic','Meiryo',sans-serif";
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function T(x, y, s, o = {}) {
  return `<text x="${x}" y="${y}" font-size="${o.size||18}" font-weight="${o.w||500}" fill="${o.fill||CH}"${o.anchor?` text-anchor="${o.anchor}"`:''}>${esc(s)}</text>`;
}
const L = (x1,y1,x2,y2,o={}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.c||CH}" stroke-width="${o.w||2}" stroke-linecap="round"${o.dash?` stroke-dasharray="${o.dash}"`:''}${o.op?` opacity="${o.op}"`:''}/>`;
const C = (x,y,r,o={}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.fill||'none'}"${o.c?` stroke="${o.c}" stroke-width="${o.w||2}"`:''}${o.op?` opacity="${o.op}"`:''}/>`;
const R = (x,y,w,h,o={}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx||0}" fill="${o.fill||'none'}"${o.c?` stroke="${o.c}" stroke-width="${o.w||2}"`:''}${o.dash?` stroke-dasharray="${o.dash}"`:''}${o.op?` opacity="${o.op}"`:''}/>`;
// 分数(チョークの横線)
function frac(cx, y, top, bot, o = {}) {
  const s = o.size || 22, w = Math.max(top.length, bot.length) * s * (o.k || 0.95) + 16;
  return T(cx, y, top, { size: s, w: 700, anchor: 'middle', fill: o.fill }) + L(cx - w/2, y + 12, cx + w/2, y + 12, { c: o.fill || CH }) + T(cx, y + 12 + s + 8, bot, { size: s, w: 700, anchor: 'middle', fill: o.fill });
}
// ボード: 記事の色の板、ライン引きの点線の枠、左上に題、右下にサイト名
function board(tint, h, title, sub, body) {
  const bg = TINT[tint];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${h}" font-family="${FONT}">
<rect width="800" height="${h}" rx="20" fill="${bg}"/>
<rect x="12" y="12" width="776" height="${h-24}" rx="14" fill="none" stroke="${CH}" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".45"/>
${T(40, 62, title, { size: 26, w: 700 })}
${sub ? T(40, 92, sub, { size: 15, fill: MU }) : ''}
${body}
${T(760, h - 26, 'Somirai Lab', { size: 13, fill: MU, anchor: 'end' })}
</svg>
`;
}

const FIGS = [];
const add = (f) => FIGS.push(f);

// 1 打順ごとの打席数
add({ file:'baseball-batting-order', tint:'leather', after:'打順の意味', alt:'打順ごとの1試合あたりの打席数のグラフ。1番4.72、2番4.61、3番4.49、4番4.38、5番4.28、6番4.17、7番4.07、8番3.95、9番3.84', cap:'1番と9番の差は1試合で約0.9打席。143試合では約127打席になります（記事の早見表の数字）', build(){
  const v=[4.72,4.61,4.49,4.38,4.28,4.17,4.07,3.95,3.84]; let b='';
  v.forEach((x,i)=>{ const y=130+i*36, w=x/5*500; b+=T(56,y+7,`${i+1}番`,{size:18,w:700,anchor:'middle'})+R(96,y-12,w,22,{rx:4,fill:i===0?YE:CH,op:i===0?1:.85})+T(96+w+12,y+7,x.toFixed(2),{size:18,w:700,fill:i===0?YE:CH}); });
  return board('leather',490,'打順ごとの、1試合あたりの打席数','上の打順ほど打席が多く回る（9人が順番に打つため）',b+T(96,460,'0',{size:13,fill:MU})+L(96,446,96,108,{c:MU,w:1.5}));
}});

// 2 打撃成績の計算式
add({ file:'baseball-batting-stats', tint:'leather', after:'主な打撃成績指標', alt:'打率・出塁率・長打率・OPSの計算式', cap:'出塁率の分母には犠飛が入り、犠打（送りバント）は入りません', build(){
  let b='';
  const cell=(cx,y,name,top,bot)=>T(cx,y,name,{size:22,w:700,fill:YE,anchor:'middle'})+(bot?frac(cx,y+46,top,bot,{size:20}):T(cx,y+62,top,{size:22,w:700,anchor:'middle'}));
  b+=cell(210,140,'打率','安打','打数')+cell(590,140,'長打率','塁打','打数');
  b+=cell(210,300,'出塁率','安打＋四球＋死球','打数＋四球＋死球＋犠飛')+cell(590,300,'OPS','出塁率 ＋ 長打率',null);
  b+=L(400,120,400,420,{c:MU,dash:'2 7',w:2})+L(60,250,740,250,{c:MU,dash:'2 7',w:2});
  return board('leather',470,'打撃成績の4つの計算式','LUMBER はこの式で自動計算します',b);
}});

// 3 与四球率・奪三振率
add({ file:'baseball-bb9-k9-calculation', tint:'teal', after:'4つの計算式', alt:'与四球率と奪三振率の計算式と例題。6回・与四球3は3×9÷6=4.50、6回・奪三振7は7×9÷6=10.50', cap:'1/3回があるときは「×27÷アウト数」で計算します（5回1/3＝16アウト）', build(){
  let b=T(210,135,'与四球率',{size:22,w:700,fill:YE,anchor:'middle'})+frac(210,185,'与四球 × 9','投球回')+T(590,135,'奪三振率',{size:22,w:700,fill:YE,anchor:'middle'})+frac(590,185,'奪三振 × 9','投球回');
  b+=L(60,275,740,275,{c:MU,dash:'2 7'});
  b+=T(60,320,'例 6回・与四球3',{size:18,fill:MU})+T(60,355,'3 × 9 ÷ 6 ＝ 4.50',{size:24,w:700});
  b+=T(440,320,'例 6回・奪三振7',{size:18,fill:MU})+T(440,355,'7 × 9 ÷ 6 ＝ 10.50',{size:24,w:700});
  b+=T(60,410,'1/3回があるとき：× 27 ÷ アウト数',{size:20,w:700,fill:YE});
  return board('teal',470,'与四球率・奪三振率は「×9÷投球回」','9イニング投げたら何個になるかに直した数字',b);
}});

// 4 防御率
add({ file:'baseball-era-calculation', tint:'red', after:'1/3」「2/3」をどう計算するか', alt:'投球回とアウト数の対応（5回=15、5回1/3=16、5回2/3=17、6回=18）と、防御率の例題2×27÷16=3.375', cap:'投球回を「アウト数÷3」で考えると、1/3回のときも同じ式で計算できます', build(){
  let b=L(80,180,720,180,{w:3});
  [['5回',15],['5回1/3',16],['5回2/3',17],['6回',18]].forEach(([n,o],i)=>{const x=110+i*193; b+=L(x,166,x,194,{w:3})+T(x,150,n,{size:20,w:700,anchor:'middle',fill:i===1?YE:CH})+T(x,228,`${o}アウト`,{size:18,anchor:'middle',fill:i===1?YE:MU});});
  b+=T(400,300,'防御率 ＝ 自責点 × 27 ÷ アウト数',{size:24,w:700,anchor:'middle'});
  b+=T(400,355,'例 5回1/3・自責点2 → 2 × 27 ÷ 16 ＝ 3.375',{size:21,anchor:'middle',fill:YE});
  b+=T(400,400,'5回1/3 ＝ 16/3回 なので、×9÷(16/3) は ×27÷16 と同じ',{size:15,anchor:'middle',fill:MU});
  return board('red',450,'投球回は「アウトの数」で数える','1回＝3アウト。1/3回は1アウト',b);
}});

// 5 打順シミュレーター：総打席数と打席が多い打順
add({ file:'baseball-lineup-simulator', tint:'turf', after:'打順で変わるのは「打席数」', alt:'試合の総打席数が27・30・33・36のとき、各打順に何打席回るかの図。30なら1〜3番、33なら1〜6番が1打席多い', cap:'総打席数が9で割り切れないとき、余りの打席は上の打順から順に回ります', build(){
  let b=''; const rows=[27,30,33,36];
  for(let k=0;k<9;k++) b+=T(205+k*62,135,`${k+1}番`,{size:16,w:700,anchor:'middle',fill:MU});
  rows.forEach((tot,r)=>{const y=180+r*68, base=Math.floor(tot/9), ex=tot%9; b+=T(60,y+6,`${tot}打席`,{size:20,w:700});
    for(let k=0;k<9;k++){const n=base+(k<ex?1:0); for(let d=0;d<n;d++){ b+=C(205+k*62-((n-1)*13)/2+d*13, y, 5, {fill:(k<ex&&d===n-1)?YE:CH}); }}
    b+=L(60,y+30,740,y+30,{c:MU,dash:'2 7',w:1.5});});
  return board('turf',470,'総打席数で、だれに1打席多く回るか','点1つが1打席。黄色が「余り」で回る打席',b);
}});

// 6 オーダーの作り方 5手順
add({ file:'baseball-order-maker', tint:'turf', after:'オーダーを決める順番と時期', alt:'オーダーを決める5つの手順。出席者を確定、守備位置、打順、控えと投手、共有・提出', cap:'守備位置を先に決めてから打順を組むと、9人の顔ぶれが早く固まります', build(){
  const st=[['出席者を確定','前々日〜前日の昼'],['守備位置','前日'],['打順','前日'],['控えと投手','前日'],['共有・提出','前日の夜／当日']]; let b=L(100,190,700,190,{w:3,dash:'2 9'});
  st.forEach(([a,t],i)=>{const x=100+i*150; b+=C(x,190,26,{fill:i===0?YE:CH})+T(x,199,i+1,{size:24,w:700,anchor:'middle',fill:TINT.turf})+T(x,258,a,{size:18,w:700,anchor:'middle'})+T(x,290,t,{size:14,anchor:'middle',fill:MU});});
  return board('turf',360,'オーダーを決める5つの手順','前々日から始めて、前日の夜に共有する',b);
}});

// 7 オーダー表の記入例
add({ file:'baseball-order-sheet', tint:'turf', after:'オーダー表の記入例', alt:'オーダー表の記入例。1番 中堅手 山田、2番 遊撃手 鈴木…9番 投手 小林（架空の名前）', cap:'記入例の名前は架空です。守備位置は番号と名前の両方を書くと読み違いが減ります', build(){
  const rows=[[8,'山田 太郎','8 中堅手'],[6,'鈴木 次郎','6 遊撃手'],[3,'田中 三郎','3 一塁手'],[5,'佐藤 四郎','5 三塁手'],[7,'高橋 五郎','7 左翼手'],[2,'伊藤 六郎','2 捕手'],[4,'渡辺 七郎','4 二塁手'],[9,'中村 八郎','9 右翼手'],[1,'小林 九郎','1 投手']];
  let b=R(70,110,660,420,{rx:8,fill:PAPER}); const X=[110,200,380,590];
  ['打順','背番号','選手名','守備位置'].forEach((h,i)=>b+=T(X[i],148,h,{size:16,w:700,fill:INK,anchor:i<2?'middle':'start'}));
  b+=L(84,162,716,162,{c:INK,w:2});
  rows.forEach((r,i)=>{const y=196+i*36; b+=T(110,y,i+1,{size:18,w:700,fill:INK,anchor:'middle'})+T(200,y,r[0],{size:18,fill:INK,anchor:'middle'})+T(380,y,r[1],{size:18,fill:INK})+T(590,y,r[2],{size:18,fill:INK})+L(84,y+12,716,y+12,{c:'#CFC8BC',w:1});});
  [155,245,565].forEach(x=>b+=L(x,124,x,516,{c:'#CFC8BC',w:1}));
  return board('turf',560,'オーダー表の記入例','打順・背番号・選手名・守備位置を1行に',b);
}});

// 8 投球数70球は何回まで
add({ file:'baseball-pitch-count', tint:'navy', after:'上限を「何回まで」に直す早見表', alt:'上限70球で投げられる回数の目安。1イニング12球なら約5.8回、15球なら約4.7回、17球なら約4.1回、20球なら約3.5回', cap:'計算は「70 ÷ 1イニングの平均球数」。例：70 ÷ 15 ＝ 4.66…で約4.7回', build(){
  const d=[[12,5.8],[15,4.7],[17,4.1],[20,3.5]]; let b='';
  for(let k=0;k<6;k++) b+=T(230+k*72+32,132,`${k+1}回`,{size:14,anchor:'middle',fill:MU});
  d.forEach(([p,inn],i)=>{const y=160+i*64; b+=T(60,y+30,`1回${p}球`,{size:20,w:700});
    for(let k=0;k<6;k++){const f=Math.max(0,Math.min(1,inn-k)); b+=R(230+k*72,y,64,40,{rx:6,c:MU,w:1.5}); if(f>0) b+=R(230+k*72,y,64*f,40,{rx:6,fill:i===1?YE:CH,op:.9});}
    b+=T(740,y+30,`約${inn}回`,{size:20,w:700,anchor:'end',fill:i===1?YE:CH});});
  return board('navy',460,'上限70球で、何回まで投げられるか','1イニングに投げる球数で変わる',b.replace(/(<text x="740")/g,'$1'));
}});

// 9 守備位置の番号
add({ file:'baseball-stamen-guide', tint:'turf', after:'ポジション番号の早見表', alt:'守備位置の番号の図。1投手、2捕手、3一塁手、4二塁手、5三塁手、6遊撃手、7左翼手、8中堅手、9右翼手', cap:'スコアブックやスタメン表では、守備位置をこの番号で書きます', build(){
  const hx=400, hy=470; let b='';
  b+=L(hx,hy,140,210,{w:2.5})+L(hx,hy,660,210,{w:2.5})+`<path d="M140 210 Q400 -10 660 210" fill="none" stroke="${CH}" stroke-width="2.5"/>`;
  b+=`<path d="M${hx} ${hy} L${hx+105} ${hy-105} L${hx} ${hy-210} L${hx-105} ${hy-105} Z" fill="none" stroke="${CH}" stroke-width="2.5"/>`;
  const P=[[1,'投手',400,372],[2,'捕手',400,500],[3,'一塁手',530,352],[4,'二塁手',480,280],[5,'三塁手',270,352],[6,'遊撃手',320,280],[7,'左翼手',215,190],[8,'中堅手',400,150],[9,'右翼手',585,190]];
  P.forEach(([n,name,x,y])=>{b+=C(x,y,19,{fill:YE})+T(x,y+7,n,{size:20,w:700,anchor:'middle',fill:TINT.turf})+T(x+26,y+6,name,{size:16,w:700});});
  return board('turf',540,'守備位置の番号','1〜9の番号で書く（指名打者はDH）',b);
}});

// 10 1・3塁のダブルスチール
add({ file:'baseball-strategy-scoring', tint:'navy', after:'ダブルスチールで一人がアウトになったとき', alt:'1・3塁のダブルスチールの記録。両方セーフなら二人とも盗塁。三塁走者が本塁でアウトなら一塁走者は盗塁にならない。一塁走者が二塁でアウトなら三塁走者は盗塁にならない', cap:'どちらかがアウトになると、もう一人にも盗塁はつきません（野球規則9.07(d)）', build(){
  const hx=170,hy=400,s=95; let b=`<path d="M${hx} ${hy} L${hx+s} ${hy-s} L${hx} ${hy-2*s} L${hx-s} ${hy-s} Z" fill="none" stroke="${CH}" stroke-width="2.5"/>`;
  b+=C(hx+s,hy-s,10,{fill:YE})+C(hx-s,hy-s,10,{fill:YE});
  b+=`<path d="M${hx+s-8} ${hy-s-16} L${hx+12} ${hy-2*s+6}" stroke="${YE}" stroke-width="3" stroke-dasharray="6 6" fill="none"/><path d="M${hx-s+8} ${hy-s+16} L${hx-12} ${hy-6}" stroke="${YE}" stroke-width="3" stroke-dasharray="6 6" fill="none"/>`;
  b+=T(hx+s+16,hy-s+6,'一塁',{size:15,fill:MU})+T(hx-s-16,hy-s+6,'三塁',{size:15,fill:MU,anchor:'end'});
  const X=[330,560,690]; b+=T(X[0],140,'結果',{size:16,w:700,fill:MU})+T(X[1],140,'一塁走者',{size:16,w:700,fill:MU,anchor:'middle'})+T(X[2],140,'三塁走者',{size:16,w:700,fill:MU,anchor:'middle'});
  [['二人ともセーフ','盗塁','盗塁'],['三塁走者が本塁でアウト','つかない','盗塁刺'],['一塁走者が二塁でアウト','盗塁刺','つかない']].forEach((r,i)=>{const y=190+i*70; b+=T(X[0],y,r[0],{size:17,w:700})+T(X[1],y,r[1],{size:19,w:700,anchor:'middle',fill:r[1]==='つかない'?YE:CH})+T(X[2],y,r[2],{size:19,w:700,anchor:'middle',fill:r[2]==='つかない'?YE:CH})+L(X[0],y+24,750,y+24,{c:MU,dash:'2 7',w:1.5});});
  return board('navy',450,'1・3塁のダブルスチールの記録','一人がアウトになると、もう一人に盗塁はつかない',b);
}});

// 11 WHIP
add({ file:'baseball-whip-calculation', tint:'teal', after:'数えるもの・数えないもの', alt:'WHIPの計算式（被安打＋与四球）÷投球回。数えるのは安打と四球、数えないのは死球・失策・野手選択による出塁。例：6回・被安打5・与四球2は(5+2)÷6=1.17', cap:'死球はWHIPに入りません。与四死球率とは数えるものが違います', build(){
  let b=frac(400,140,'被安打 ＋ 与四球','投球回',{size:24});
  b+=T(220,265,'数える',{size:20,w:700,fill:YE,anchor:'middle'})+T(580,265,'数えない',{size:20,w:700,fill:MU,anchor:'middle'});
  ['安打','四球'].forEach((s,i)=>b+=T(220,305+i*34,s,{size:20,w:700,anchor:'middle'}));
  ['死球','失策で出塁','野手選択で出塁'].forEach((s,i)=>b+=T(580,305+i*34,s,{size:20,anchor:'middle',fill:MU}));
  b+=L(400,245,400,395,{c:MU,dash:'2 7'});
  b+=T(400,440,'例 6回・被安打5・与四球2 → (5＋2) ÷ 6 ＝ 1.17',{size:20,w:700,anchor:'middle'});
  return board('teal',480,'WHIP ＝ 1イニングに出した走者の数','安打と四球で出した走者だけを数える',b);
}});

// 12 打てない選手の打順と得点
add({ file:'batting-order-position', tint:'orange', after:'打てない選手は何番に置くか', alt:'打率.120の打てない選手を置く打順と1試合平均の得点。1番3.28点、2番3.30点、4番3.31点、9番3.37点', cap:'9番に置くと1番より1試合+0.09点。目盛りは3.20点から始まっているので、差は実際より大きく見えます', build(){
  const d=[['1番',3.28],['2番',3.30],['4番',3.31],['9番',3.37]], x0=160, x1=720, v0=3.20, v1=3.40, X=v=>x0+(v-v0)/(v1-v0)*(x1-x0); let b='';
  [3.20,3.25,3.30,3.35,3.40].forEach(v=>b+=L(X(v),120,X(v),380,{c:MU,dash:'2 7',w:1.2})+T(X(v),410,v.toFixed(2)+'点',{size:14,anchor:'middle',fill:MU}));
  d.forEach(([n,v],i)=>{const y=150+i*60; b+=T(70,y+7,n,{size:20,w:700})+L(x0,y,X(v),y,{c:i===3?YE:CH,w:3})+C(X(v),y,10,{fill:i===3?YE:CH})+T(X(v)+18,y+7,v.toFixed(2),{size:18,w:700,fill:i===3?YE:CH});});
  return board('orange',450,'打てない選手（打率.120）を何番に置くか','1試合平均の得点（打線シミュレーターで各3万試合）',b);
}});

// 13 習慣は66日
add({ file:'habit-app-temper', tint:'clay', after:'なぜ習慣化はこんなに難しいのか', alt:'新しい行動が自動的になるまでの日数の中央値66日を、66個の丸で表した図。最初の3日だけ塗られている', cap:'ロンドン大学（UCL）Lally らの研究。66日は中央値で、人によって大きく違います', build(){
  let b=''; for(let i=0;i<66;i++){const c=i%11, r=Math.floor(i/11), x=90+c*60, y=140+r*50; b+=C(x,y,16,i<3?{fill:YE}:{c:CH,w:2,op:.8});}
  b+=T(90,450,'3日',{size:18,w:700,fill:YE})+T(710,450,'66日',{size:18,w:700,anchor:'end'});
  return board('clay',490,'行動が自動になるまで：中央値66日','丸1つが1日。三日坊主は、まだ最初の3つ目',b);
}});

// 14 KURA 比較
add({ file:'kakeibo-kura', tint:'gold', after:'ブラウザで使える無料家計簿ツール', alt:'一般的な家計簿アプリとKURAの比較。インストール、会員登録、データの保存先、料金、使い始めまでの時間', cap:'KURA のデータは使っている端末の中だけに保存されます', build(){
  const rows=[['インストール','必要','不要'],['会員登録','必要なことが多い','不要'],['データの保存先','外部のサーバー','端末の中'],['料金','無料〜月額','無料'],['使い始めまで','数分〜数十分','数秒']]; let b='';
  b+=T(400,135,'よくある家計簿アプリ',{size:16,w:700,fill:MU,anchor:'middle'})+T(640,135,'KURA',{size:18,w:700,fill:YE,anchor:'middle'});
  rows.forEach((r,i)=>{const y=185+i*56; b+=T(60,y,r[0],{size:18,w:700})+T(400,y,r[1],{size:18,anchor:'middle',fill:MU})+T(640,y,r[2],{size:20,w:700,anchor:'middle',fill:YE})+L(60,y+20,740,y+20,{c:MU,dash:'2 7',w:1.2});});
  return board('gold',490,'家計簿アプリとKURAの違い','ブラウザで開くだけ。登録もインストールもいらない',b);
}});

// 15 DH制の年表
add({ file:'koshien-2026-dh-rule', tint:'navy', after:'高校野球・NPB・MLBのDH制比較', alt:'DH制の導入の年表。1973年アメリカンリーグ、1975年パ・リーグ、2022年MLB全球団、2026年度高校野球、2027年セ・リーグ', cap:'高校野球は2026年度から（全国大会は春の選抜から）。使うかどうかはチームが選べます', build(){
  const x0=80,x1=720,y0=1970,y1=2030,X=y=>x0+(y-y0)/(y1-y0)*(x1-x0), ly=260; let b=L(x0,ly,x1,ly,{w:3});
  [1970,1980,1990,2000,2010,2020,2030].forEach(y=>b+=L(X(y),ly-8,X(y),ly+8,{c:MU})+T(X(y),ly+34,y,{size:13,anchor:'middle',fill:MU}));
  const ev=[[1973,'ア・リーグ',-1,0],[1975,'パ・リーグ',1,0],[2022,'MLB全球団',-1,0],[2026,'高校野球',1,1],[2027,'セ・リーグ',-1,1]];
  ev.forEach(([y,n,up,hl],i)=>{const x=X(y), yy=up<0?(i===4?150:175):(i===3?370:345); b+=C(x,ly,8,{fill:hl&&n==='高校野球'?YE:CH})+L(x,ly+(up<0?-10:10),x,yy+(up<0?12:-26),{c:MU,w:1.5})+T(x,yy,`${y} ${n}`,{size:17,w:700,anchor:i>=2?'end':'start',fill:n==='高校野球'?YE:CH});});
  return board('navy',420,'DH制（指名打者）が始まった年','どれも打順は9人（DHを含む）',b);
}});

// 16 MARGINALIA 3ステップ
add({ file:'memo-marginalia', tint:'teal', after:'MARGINALIAの使い方', alt:'MARGINALIAの使い方3ステップ。ブラウザで開く、メモを書く・TODOを足す、必要になったら整理する', cap:'最初の1週間は整理しないで、書くことだけを続けるのがおすすめです', build(){
  const st=[['ブラウザで開く','登録・ダウンロードなし'],['書く・TODOを足す','開いたらすぐ書ける'],['必要なら整理','整理はあとでいい']]; let b='';
  st.forEach(([a,t],i)=>{const x=150+i*250; b+=C(x,175,30,{fill:i===1?YE:CH})+T(x,185,i+1,{size:26,w:700,anchor:'middle',fill:TINT.teal})+T(x,250,a,{size:19,w:700,anchor:'middle'})+T(x,282,t,{size:15,anchor:'middle',fill:MU}); if(i<2) b+=L(x+45,175,x+205,175,{dash:'2 9',w:3});});
  return board('teal',340,'MARGINALIAの使い方は3ステップ','まず書く。整理はそのあと',b);
}});

// 17 昔ながら vs 現代型
add({ file:'modern-batting-order', tint:'orange', after:'比べ方：同じ9人で並べ方だけ変える', alt:'同じ9人の昔ながらの打順と現代型の打順。2番が小技型から強打者に、3番が強打者から巧打者に、6番と7番も入れ替わる。現代型は1試合+0.04点', cap:'各20万試合のシミュレーション。現代型は1試合+0.04点、143試合で約6点の差でした', build(){
  const a=['出塁型','小技型','強打者','長距離','中距離','巧打者','平均的','守備型','捕手'], m=['出塁型','強打者','巧打者','長距離','中距離','平均的','小技型','守備型','捕手']; let b='';
  b+=T(300,130,'昔ながら',{size:18,w:700,anchor:'middle',fill:MU})+T(560,130,'現代型',{size:18,w:700,anchor:'middle',fill:YE});
  a.forEach((x,i)=>{const y=168+i*36, d=x!==m[i]; b+=T(140,y,`${i+1}番`,{size:18,w:700,anchor:'middle',fill:MU})+T(300,y,x,{size:19,anchor:'middle',fill:d?CH:MU})+T(560,y,m[i],{size:19,w:d?700:500,anchor:'middle',fill:d?YE:MU}); if(d) b+=L(360,y-6,500,y-6,{c:MU,dash:'2 6',w:1.5});});
  b+=T(400,510,'現代型 ＋0.04点／試合（143試合で約6点）',{size:22,w:700,anchor:'middle'});
  return board('orange',550,'同じ9人で、並べ方だけを変える','黄色が昔ながらの打順から動いた選手',b);
}});

// 18 新チームの打順パターン
add({ file:'new-team-lineup', tint:'turf', after:'打順は1つに決めない', alt:'新チームの打順の4パターン。A基本形、B対好投手型、C追う展開型、D主力欠場型', cap:'まず基本形Aを固め、B〜Dは基本形から1〜2か所だけ変えた形にします', build(){
  const p=[['A','基本形','通常の試合すべて'],['B','対好投手型','上位に粘れる選手。出塁優先'],['C','追う展開型','長打力のある選手を1つ前へ'],['D','主力欠場型','前後を1〜2枠だけ入れ替え']]; let b='';
  p.forEach(([k,n,t],i)=>{const x=60+(i%2)*350, y=120+Math.floor(i/2)*130; b+=R(x,y,330,110,{rx:12,c:i===0?YE:CH,w:i===0?3:2,dash:i===0?null:'2 7'})+T(x+28,y+52,k,{size:34,w:700,fill:i===0?YE:CH})+T(x+80,y+46,n,{size:20,w:700})+T(x+80,y+80,t,{size:15,fill:MU});});
  return board('turf',400,'打順は4つのパターンで持っておく','基本形をもとに、場面で切り替える',b);
}});

// 19 三日坊主の3つの罠
add({ file:'sanbikoboshi-kagaku', tint:'clay', after:'「三日坊主」は性格の問題ではなく', alt:'三日坊主になる3つの罠と解決。意志力を使いすぎる→考えなくていい仕組み、完璧主義→積み上げ式、すぐに報酬がない→その場で返ってくる記録', cap:'どれも性格ではなく仕組みの問題。仕組みを変えれば続けやすくなります', build(){
  const r=[['意志力を使いすぎる','考えなくていい仕組みにする'],['1日休むと全部やめる','0か100かを積み上げ式にする'],['すぐに報酬がない','押したらその場で返ってくる']]; let b='';
  b+=T(70,135,'罠',{size:16,w:700,fill:MU})+T(450,135,'解決',{size:16,w:700,fill:YE});
  r.forEach(([a,s],i)=>{const y=190+i*72; b+=T(70,y,a,{size:20,w:700})+`<path d="M360 ${y-7} L420 ${y-7} M408 ${y-17} L420 ${y-7} L408 ${y+3}" stroke="${YE}" stroke-width="3" fill="none" stroke-linecap="round"/>`+T(450,y,s,{size:19,w:700,fill:YE})+L(70,y+28,740,y+28,{c:MU,dash:'2 7',w:1.2});});
  return board('clay',420,'三日坊主になる3つの罠','どれも意志の弱さではなく、仕組みの問題',b);
}});

// 20 ソフトボールと野球の塁間
add({ file:'softball-batting-order', tint:'red', after:'野球との違いが打順に与える4つの影響', alt:'野球とソフトボールの塁間を同じ縮尺で重ねた図。野球27.431m、ソフトボール18.29m（約3分の2）', cap:'塁間が短いぶん、内野安打が出やすく、足の速い打者の価値が上がります', build(){
  const hx=250,hy=440,k=7.2; const dia=(m,o)=>{const s=m*k/Math.SQRT2; return `<path d="M${hx} ${hy} L${hx+s} ${hy-s} L${hx} ${hy-2*s} L${hx-s} ${hy-s} Z" fill="none" stroke="${o.c}" stroke-width="${o.w}"${o.dash?` stroke-dasharray="${o.dash}"`:''}/>`;};
  let b=dia(27.431,{c:CH,w:2.5,dash:'2 8'})+dia(18.29,{c:YE,w:3.5});
  b+=T(500,200,'野球',{size:20,w:700,fill:CH})+T(500,232,'塁間 27.431m',{size:22,w:700})+T(500,300,'ソフトボール',{size:20,w:700,fill:YE})+T(500,332,'塁間 18.29m',{size:22,w:700,fill:YE})+T(500,380,'野球の約3分の2',{size:16,fill:MU});
  return board('red',480,'塁間の長さを同じ縮尺で比べる','点線が野球、黄色がソフトボール',b);
}});

// 21 東京の日の入り
add({ file:'winter-practice-sunset', tint:'orange', after:'日の入りがいちばん早いのは冬至ではない', alt:'東京の日の入り時刻の変化（11月〜2月）。いちばん早いのは11月29日〜12月13日の16時28分で、冬至12月22日は16時32分', cap:'国立天文台の暦計算による東京の日の入り（記事の表の値）', build(){
  const pts=[['11/1',0,'16:46'],['11/15',14,'16:35'],['11/20',19,'16:32'],['11/29',28,'16:28'],['12/13',42,'16:28'],['12/22',51,'16:32'],['12/31',60,'16:37'],['1/1',61,'16:38'],['1/15',75,'16:51'],['1/31',91,'17:07'],['2/1',92,'17:08'],['2/15',106,'17:22'],['2/28',119,'17:35']];
  const m=s=>{const [h,mm]=s.split(':').map(Number);return h*60+mm;}, x0=90,x1=740,X=d=>x0+d/119*(x1-x0), yA=m('16:20'),yB=m('17:40'), Y=t=>420-(t-yA)/(yB-yA)*290; let b='';
  ['16:30','17:00','17:30'].forEach(s=>b+=L(x0,Y(m(s)),x1,Y(m(s)),{c:MU,dash:'2 7',w:1.2})+T(x0-10,Y(m(s))+5,s,{size:13,anchor:'end',fill:MU}));
  [['11月',0],['12月',30],['1月',61],['2月',92]].forEach(([n,d])=>b+=T(X(d),448,n,{size:14,anchor:'start',fill:MU}));
  b+=`<polyline points="${pts.map(p=>X(p[1]).toFixed(1)+','+Y(m(p[2])).toFixed(1)).join(' ')}" fill="none" stroke="${CH}" stroke-width="3" stroke-linejoin="round"/>`;
  b+=L(X(28),Y(m('16:28')),X(42),Y(m('16:28')),{c:YE,w:6})+T(X(35),Y(m('16:28'))+30,'いちばん早い 16:28',{size:16,w:700,anchor:'middle',fill:YE});
  b+=C(X(51),Y(m('16:32')),7,{fill:CH})+T(X(51)+12,Y(m('16:32'))-14,'冬至 16:32',{size:15,w:700});
  return board('orange',480,'東京の日の入り（11月〜2月）','いちばん早いのは冬至ではなく12月上旬',b);
}});

// 22 ゼロ秒思考
add({ file:'zero-second-thinking-app', tint:'teal', after:'ゼロ秒思考とは何か', alt:'ゼロ秒思考の1ページの図。1件1ページ、1ページ1分以内、4〜6行、毎日10ページ', cap:'書籍『ゼロ秒思考』（赤羽雄二 著）で紹介されている方法。紙で行う正式な手順は書籍で確認してください', build(){
  let b=R(80,120,340,330,{rx:8,fill:PAPER})+T(104,162,'テーマ（1件1ページ）',{size:17,w:700,fill:INK})+L(104,176,396,176,{c:INK,w:2});
  for(let i=0;i<5;i++) b+=L(104,214+i*42,i===4?300:396,214+i*42,{c:'#B9B1A4',w:2,dash:i===4?'2 6':null});
  b+=T(250,430,'4〜6行',{size:16,w:700,fill:INK,anchor:'middle'});
  b+=C(570,210,58,{c:YE,w:5})+T(570,222,'1分',{size:32,w:700,anchor:'middle',fill:YE});
  b+=T(470,330,'1ページを1分以内に',{size:20,w:700})+T(470,370,'毎日10ページ',{size:20,w:700})+T(470,410,'うまく書こうとしない',{size:17,fill:MU});
  return board('teal',490,'ゼロ秒思考の1ページ','書くことで考える。60秒で止める',b);
}});

// 23 打率・出塁率・長打率・OPSの例題
add({ file:'baseball-batting-average-ops', tint:'leather', after:'例題：1人の成績から4つの率を出す', alt:'例題の成績（39打席・30打数・9安打うち二塁打2・三塁打1・本塁打1、四球5・死球1・犠打2・犠飛1）から、打率9÷30=.300、出塁率15÷37=.405、長打率16÷30=.533、OPS=.939を出す図', cap:'塁打は 単打5×1＋二塁打2×2＋三塁打1×3＋本塁打1×4＝16。犠打2は打率にも出塁率にも入りません', build(){
  let b='';
  b+=R(40,112,720,72,{rx:10,fill:'rgba(247,245,238,.10)'});
  b+=T(60,142,'39打席 ＝ 30打数 ＋ 四球5 ＋ 死球1 ＋ 犠打2 ＋ 犠飛1',{size:19,w:700});
  b+=T(60,170,'安打9（単打5・二塁打2・三塁打1・本塁打1）　塁打16',{size:16,fill:MU});
  const cell=(cx,y,name,top,bot,ans)=>T(cx,y,name,{size:20,w:700,fill:YE,anchor:'middle'})+frac(cx,y+40,top,bot,{size:19})+T(cx,y+128,ans,{size:30,w:700,anchor:'middle',fill:YE});
  b+=cell(140,232,'打率','安打 9','打数 30','.300');
  b+=cell(400,232,'出塁率','9＋5＋1','30＋5＋1＋1','.405');
  b+=cell(660,232,'長打率','塁打 16','打数 30','.533');
  b+=L(60,392,740,392,{c:MU,dash:'2 7',w:2});
  b+=T(60,432,'OPS ＝ 出塁率 ＋ 長打率 ＝ 0.4054… ＋ 0.5333… ≒ .939',{size:21,w:700});
  b+=T(60,462,'（丸めた .405 ＋ .533 を足すと .938。どちらで出すかはチームで統一）',{size:15,fill:MU});
  return board('leather',510,'例題：1人の成績から4つの率を出す','分母に何を入れるかが、それぞれ違う',b);
}});

// 24 打順の重要度
add({ file:'batting-order-importance', tint:'orange', after:'打順の重要度ランキング', alt:'強打者を1番から9番のどこに置くかで変わる1試合の得点差のグラフ。1番を基準に2番−0.005、3番−0.014、4番−0.010、5番−0.020、6番−0.035、7番−0.039、8番−0.048、9番−0.060点。二死走者なしで回る割合は3番が20.9%で最も高い', cap:'左の棒は強打者をその打順に置いたときの損（1番が基準）。右は二死走者なしで回る割合で、3番だけが2割を超えます', build(){
  const d=[0,.005,.014,.010,.020,.035,.039,.048,.060], z=[10.4,10.2,20.9,10.7,10.4,14.3,13.7,12.3,12.8]; let b='';
  b+=T(96,134,'強打者を置いたときの損（点／試合）',{size:16,w:700,fill:MU})+T(520,134,'二死走者なしで回る割合',{size:16,w:700,fill:MU});
  d.forEach((x,i)=>{ const y=172+i*38, w=x/.060*270, top=[0,1,3].includes(i); b+=T(64,y+6,`${i+1}番`,{size:19,w:700,anchor:'middle',fill:top?YE:CH});
    b+=x?R(96,y-11,w,22,{rx:4,fill:top?YE:CH,op:top?1:.85})+T(96+w+10,y+6,'−'+x.toFixed(3),{size:16,w:700,fill:top?YE:CH}):T(96,y+6,'基準（一番点が入る）',{size:16,w:700,fill:YE});
    const v=z[i]/20.9*150, hot=i===2; b+=R(520,y-11,v,22,{rx:4,fill:hot?YE:CH,op:hot?1:.55})+T(520+v+10,y+6,z[i].toFixed(1)+'%',{size:16,w:700,fill:hot?YE:CH}); });
  b+=T(40,524,'1番・2番・4番が上位。3番は二死走者なしが約2倍',{size:19,w:700});
  return board('orange',560,'打順の重要度：強打者は何番に置くと得か','平均的な8人＋強打者1人、各150万試合のシミュレーション',b);
}});

if (require.main === module) {
  FIGS.forEach(f => fs.writeFileSync(path.join(__dirname, 'fig-' + f.file + '.svg'), f.build()));
  console.log(FIGS.length + ' figures');
}
module.exports = { FIGS };
