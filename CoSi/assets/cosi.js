
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
$('#quick-start').onclick = () => $('#code-box').showModal();
$$('[data-zoom]').forEach(button => button.onclick = () => {
  $('#large-fig').src = $('#overview-fig').src;
  $('#zoom-box').showModal();
  $('.wide').scrollLeft = 0;
});
$$('dialog').forEach(dialog => {
  dialog.querySelector('[data-dismiss]').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if(event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if(event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
});
$$('[data-copy]').forEach(button => {
  const label = button.querySelector('span');
  const original = label.textContent;
  let timer;
  button.onclick = async () => {
    const source = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent);
      label.textContent = 'Copied';
    } catch {
      const selection = window.getSelection();
      selection.removeAllRanges();
      const range = document.createRange();
      range.selectNodeContents(source);
      selection.addRange(range);
      const copied = document.execCommand('copy');
      if(copied) selection.removeAllRanges();
      label.textContent = copied ? 'Copied' : 'Text selected';
    }
    clearTimeout(timer);
    timer = setTimeout(() => label.textContent = original, 2000);
  };
});
const navLinks = $$('nav a');
const sectionList = $$('main>section');
function updateNav(){
  let id = 'overview';
  for (const section of sectionList) if(section.getBoundingClientRect().top <= 150) id = section.id;
  navLinks.forEach(a => {
    if(a.hash === '#' + id) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',updateNav,{passive:true});
updateNav();

// A regular field of masked and unmasked positions around the title.
$$('.field svg').forEach((svg, side) => {
  let seed = side ? 743 : 394;
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  let markup = '';
  for(let col=0;col<23;col++){
    for(let row=0;row<11;row++){
      const center = 4.9 + Math.sin(col*.365+side*.9)*1.42 - col*.052;
      const strength = (1-Math.abs(row-center)/5.2)*(1-col/25);
      if(strength<.06 || random() > Math.min(.97,strength*1.85)) continue;
      const solid = random() < .50;
      const opacity = Math.min(.54,(.14+random()*.48)*strength);
      const size = 15.5;
      markup += '<rect x="'+ (col*22 - 3) +'" y="'+(row*22+9)+'" width="'+size+'" height="'+size+'" rx="3.2" fill="'+ (solid ? '#8774ea' : '#ebe9ff') +'" stroke="'+(solid?'none':'#9486e6')+'" stroke-width="1.3" opacity="'+opacity.toFixed(2)+'"/>';
    }
  }
  svg.innerHTML = markup;
});

// A five-position illustration of the two trajectories in the method figure.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const paths = [
  {row: $('#native'), answer:['3','×','2','=','3'], order:[4,3,0,2,1]},
  {row: $('#hybrid'), answer:['3','×','2','=','6'], order:[0,2,1,3,4]}
];
const captions = [
  'Native commits to 3 as the answer. Hybrid starts with the number of bicycles.',
  'Hybrid reveals both operands first. The answer is still masked.',
  'Hybrid now has the full expression 3 × 2. Native has already fixed the answer.',
  'The two paths now give the same predictor different context.',
  'Only the hybrid path gets 6. CoSi keeps this trajectory for selector training.'
];
let step = reduced.matches ? 5 : 1;
let playing = !reduced.matches;
let visible = true;
let timer;
const steps = captions.map((_,i) => {
  const b = document.createElement('button');
  b.title = 'Step ' + (i+1);
  b.setAttribute('aria-label','Go to step ' + (i+1));
  b.onclick = () => { step = i+1; playing = false; draw(); };
  $('#steps').append(b);
  return b;
});
for(const path of paths) path.tiles = path.answer.map(() => {
  const token = document.createElement('span');
  path.row.append(token);
  return token;
});
function draw(){
  $('#demo').classList.toggle('finished',step === 5);
  for(const path of paths){
    const text = [];
    path.tiles.forEach((tile,i) => {
      const rank = path.order.indexOf(i)+1;
      const mask = rank>step;
      const content = mask ? 'M' : path.answer[i];
      tile.textContent = content;
      tile.className = 'token'+(mask?' mask':rank===step?' current':'');
      tile.title = mask?'Masked position':'Revealed at step '+rank;
      text.push(mask?'masked':content);
    });
    path.row.setAttribute('aria-label',text.join(' '));
  }
  $('#counter').textContent = 'Step ' + step + ' / 5';
  steps.forEach((b,i) => {
    b.setAttribute('aria-pressed', i+1===step);
    b.classList.toggle('past',i+1<step);
  });
  $('#caption').textContent = captions[step-1];
  syncPlay();
}
function syncPlay(){
  clearTimeout(timer);
  $('#demo').classList.toggle('paused',!playing);
  $('#toggle span').textContent = playing?'Pause':'Play';
  $('#toggle use').setAttribute('href',playing?'#pause':'#play');
  if(playing && visible && !document.hidden && !$('dialog[open]')) {
    timer = setTimeout(() => {step = step%5+1;draw()},step===5?5500:3100);
  }
}
$('#toggle').onclick = () => {playing=!playing;syncPlay()};
$('#again').onclick = () => {step=1;playing=true;draw()};
document.addEventListener('visibilitychange',syncPlay);
$$('dialog').forEach(d => new MutationObserver(syncPlay).observe(d,{attributes:true,attributeFilter:['open']}));
if('IntersectionObserver' in window) new IntersectionObserver(entries => {visible=entries[0].isIntersecting;syncPlay()}).observe($('#demo'));
reduced.addEventListener('change', e => {if(e.matches){playing=false;step=5;draw()}});
draw();

function switchGroup(id,onChange) {
  const items = $$(id+' button');
  items.forEach((item,i) => item.onclick = () => {
    items.forEach(other => other.setAttribute('aria-pressed',other===item));
    onChange(i);
  });
}
const number = (x, signed=false) => ((x>0 && signed)?'+':'')+x.toFixed(2).replace('-','−');
function bars(element, data, min, max, unit='', signed=false){
  const pos = x => (100*(x-min)/(max-min)).toFixed(4)+'%';
  const chart = $(element);
  chart.style.setProperty('--zero',pos(0));
  chart.style.setProperty('--showaxis',min<0?'block':'none');
  chart.innerHTML = data.map(([name,val,kind]) => {
    const start = pos(Math.min(0,val));
    const length = (100*Math.abs(val)/(max-min)).toFixed(4)+'%';
    return '<div class="bar '+kind+(val<0?' neg':'')+'"><span class="bar-name">'+name+'</span><div aria-hidden="true" class="track"><div class="bar-fill" style="--start:'+start+';--length:'+length+'"></div></div><span class="bar-value">'+number(val,signed)+unit+'</span></div>';
  }).join('');
}

// Controlled interventions from Table 1. These are separate from CoSi training.
const experiments = [["GSM8K accuracy", "Summarization", "Math", 79.23, 66.19, 74.75], ["GSM8K accuracy", "Code", "Math", 79.23, 73.31, 78.01], ["HumanEval pass@1", "Summarization", "Code", 39.63, 26.22, 29.88]];
function showExperiment(index) {
  const [metric,after,origin,first,native,hybrid] = experiments[index];
  $('#unit').textContent = 'Table 1 · '+metric+' · LLaDA-8B-Instruct · Sequential fine-tuning through '+after;
  bars('#intervention-chart', [['After '+origin,first,''],['Current selector',native,'compare'],['Historical selector',hybrid,'main']],0,100,'%');
  $('#takeaway').innerHTML = '<b>'+number(hybrid-native,true)+' pp</b><span>Restoring the '+origin+' selector recovers '+Math.round(100*(hybrid-native)/(first-native))+'% of the loss with the predictor held fixed.</span>';
}
switchGroup('#interventions',showExperiment);
showExperiment(0);

// Tables 2 and 3. Each pair holds the reported score and standard deviation.
const datasets = [
  {name:"Multi-domain · LLaDA-8B-Instruct", results:[
    ["SeqFT", [40.19, 1.62], [58.36, 1.51], [-12.97, 1.43]],
    ["EWC", [40.41, 1.25], [58.17, 1.11], [-11.36, 1.67]],
    ["LwF", [41.33, 1.06], [59.4, 0.97], [-11.37, 1.12]],
    ["O-LoRA", [47.22, 1.34], [61.6, 1.18], [-2.75, 1.4]],
    ["ER", [46.44, 1.65], [61.83, 1.15], [-4.76, 1.24]],
    ["DER++", [47.8, 1.33], [62.0, 1.18], [-1.98, 1.37]],
    ["SEEKR", [48.38, 1.14], [62.25, 1.21], [-0.69, 1.01]],
    ["CoSi", [49.76, 1.52], [62.77, 1.69], [1.14, 1.54]]]},
  {name:"Spider-Stream · LLaDA-8B-Instruct", results:[
    ["SeqFT", [58.13, 1.15], [66.63, 1.18], [-15.35, 1.6]],
    ["EWC", [66.36, 1.11], [70.53, 0.83], [-11.23, 1.16]],
    ["LwF", [72.16, 1.25], [69.53, 0.89], [-3.09, 0.94]],
    ["O-LoRA", [62.11, 1.28], [65.34, 0.98], [-7.86, 0.86]],
    ["ER", [64.29, 1.12], [66.15, 0.86], [-4.34, 1.19]],
    ["DER++", [62.12, 1.14], [69.51, 0.9], [-8.34, 1.33]],
    ["SEEKR", [73.46, 1.02], [73.64, 0.91], [-3.92, 1.53]],
    ["CoSi", [75.64, 1.0], [77.43, 1.36], [-6.01, 0.86]]]},
  {name:"Multi-domain · Dream-7B", results:[
    ["SeqFT", [40.47, 1.33], [60.17, 1.89], [-15.21, 2.22]],
    ["ER", [48.9, 1.26], [63.96, 1.16], [-7.04, 1.71]],
    ["DER++", [49.68, 1.07], [64.88, 1.15], [-4.75, 1.82]],
    ["SEEKR", [50.87, 1.36], [64.25, 1.48], [-2.85, 1.59]],
    ["CoSi", [55.0, 0.88], [67.17, 1.34], [0.64, 1.45]]]}
];
const metrics = [
  ['Final average performance','Mean score across all tasks after learning the final task.','FA'],
  ['Continual average performance','Mean of the stage averages, each computed over the tasks learned so far.','CA'],
  ['Backward transfer','Mean change in earlier tasks’ scores from initial acquisition to the final stage. Positive values indicate improvement.','BWT']
];
let dataset=0, metric=0;
function showResults(){
  const {name,results} = datasets[dataset];
  const [title,definition,short] = metrics[metric];
  $('#metric-title').textContent=title;
  $('#metric-note').textContent=definition;
  const data = results.map(row => [row[0],row[metric+1][0],row[0]==='CoSi'?'main':row[0]==='ER'?'compare':'']);
  const delta = data.find(a=>a[0]==='CoSi')[1]-data.find(a=>a[0]==='ER')[1];
  bars('#result-chart',data,metric===2?-16:0,metric===2?3:dataset===1?80:metric===0?60:70,'',metric===2);
  $('#result-takeaway').innerHTML='<b>'+number(delta,true)+' pts</b><span>CoSi '+short+' compared with experience replay on '+name+'.</span>';
  $('#table-caption').textContent=name+' · Mean ± standard deviation across three seeds';
  const best = [1,2,3].map(i=>Math.max(...results.map(row=>row[i][0])));
  $('#numbers').innerHTML = results.map(([method,...values]) =>
    '<tr class="'+(method==='CoSi'?'ours':'')+'"><th scope="row">'+method+'</th>'+values.map(([mean,sd],i)=>{
      const x=number(mean,i===2);
      return '<td>'+(mean===best[i]?'<strong>'+x+'</strong>':x)+' <span>± '+number(sd)+'</span></td>';
    }).join('')+'</tr>'
  ).join('');
}
switchGroup('#datasets',i=>{dataset=i;showResults()});
switchGroup('#metrics',i=>{metric=i;showResults()});
showResults();


const menu = $('#menu');
function setMenu(open){
  $('nav').classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
}
menu.onclick=()=>setMenu(!$('.topbar nav.open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('nav.open')){setMenu(false);menu.focus()}
});
function showModel(index){
  $('#proposals').innerHTML=index?'<b>0.60</b><b class="focus">0.70</b>':'<b class="focus">0.60</b><b>0.50</b>';
  $('#first-reveal').innerHTML=index?'<b class="masked">M</b><b class="focus">a</b>':'<b class="focus">a</b><b class="masked">M</b>';
  $('#final-answer').innerHTML='<b>a</b>'+(index?'<b class="fail">a</b>':'<b class="pass">b</b>');
  $('#proof-caption').innerHTML=index?'<b>Model B</b> reveals the second position first. Once it commits to <code>a</code> there, it cannot recover the correct answer.':'<b>Model A</b> reveals the first position first. With that token in context, the predictor now proposes <code>b</code> for the second position.';
}
switchGroup('#models',showModel);
showModel(0);

