// Filtering adapted from the original portfolio's project search.
const cards = [...document.querySelectorAll('.card')];
const filters = [...document.querySelectorAll('[data-filter]')];
const search = document.querySelector('input[type=search]');
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
let category = 'All';
function render(){
  const words = fold(search.value).split(/\s+/);
  let count = 0;
  cards.forEach(card => {
    card.hidden = !(category === 'All' || card.dataset.category === category) || !words.every(word => fold(card.textContent).includes(word));
    if(!card.hidden) count++;
  });
  document.querySelector('#count').textContent = count + (document.documentElement.lang === 'fr' ? ' projet(s)' : ' project(s)');
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
}
filters.forEach(button => button.addEventListener('click',()=>{category=button.dataset.filter;render()}));
search.addEventListener('input',render);
document.querySelector('.demo-top').addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
render();
