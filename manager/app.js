import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://jdodgypavtbpopsuijss.supabase.co';
const SUPABASE_KEY='sb_publishable_cibrPAw827JK0xzdu9seoA_spwQbRGj';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
let user=null,orders=[],photos={},authMode='login';
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function msg(id,text,error=false){$(id).textContent=text;$(id).style.color=error?'#ff8295':'#65d6a1'}
function toast(text,error=false){const t=$('toast');t.textContent=text;t.className='toast'+(error?' error':'');setTimeout(()=>t.className='toast',3000)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{authMode=b.dataset.mode;document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));$('auth-submit').textContent=authMode==='login'?'Entrar':'Criar minha conta';$('auth-password').autocomplete=authMode==='login'?'current-password':'new-password';msg('auth-msg','')});
$('auth-form').onsubmit=async e=>{e.preventDefault();const btn=$('auth-submit');btn.disabled=true;msg('auth-msg','Aguarde...');try{const email=$('auth-email').value.trim(),password=$('auth-password').value;if(authMode==='signup'){const {data,error}=await supabase.auth.signUp({email,password,options:{data:{display_name:email.split('@')[0]}}});if(error)throw error;if(!data.session){msg('auth-msg','Conta criada! Confirme seu e-mail e depois entre.');return}}else{const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error}await start()}catch(err){msg('auth-msg',err.message||'Não foi possível entrar.',true)}finally{btn.disabled=false}};
async function start(){const {data:{session}}=await supabase.auth.getSession();if(!session){$('auth').classList.remove('hidden');$('app').classList.add('hidden');return}user=session.user;const {data:profile,error}=await supabase.from('team_profiles').select('active').eq('user_id',user.id).single();if(error)throw error;if(!profile?.active)throw new Error('Conta sem acesso ativo.');$('user-email').textContent=user.email;$('auth').classList.add('hidden');$('app').classList.remove('hidden');await loadOrders()}
async function loadOrders(){const {data,error}=await supabase.from('orders').select('id,code,customer_name,title,description,amount,amount_paid,status,created_at').order('created_at',{ascending:false});if(error)throw error;orders=data||[];photos={};if(orders.length){const {data:rows,error:photoError}=await supabase.from('order_photos').select('order_id,storage_path').in('order_id',orders.map(o=>o.id));if(photoError)throw photoError;for(const p of rows||[]){const {data}=await supabase.storage.from('camade3d-order-photos').createSignedUrl(p.storage_path,3600);if(data?.signedUrl)photos[p.order_id]=data.signedUrl}}render()}
function render(){const q=$('order-search').value.toLowerCase(),filter=$('order-filter').value;const paid=o=>Number(o.amount)>0&&Number(o.amount_paid)>=Number(o.amount);$('count-total').textContent=orders.length;$('count-unpaid').textContent=orders.filter(o=>!paid(o)).length;$('count-undelivered').textContent=orders.filter(o=>o.status!=='entregue').length;const list=orders.filter(o=>[o.title,o.customer_name,String(o.code)].join(' ').toLowerCase().includes(q)&&(!filter||(filter==='paid'&&paid(o))||(filter==='unpaid'&&!paid(o))||(filter==='delivered'&&o.status==='entregue')||(filter==='undelivered'&&o.status!=='entregue')));if(!list.length){$('orders-list').innerHTML='<div class="empty">'+(orders.length?'Nenhum pedido encontrado.':'Ainda não há pedidos. Clique em “Adicionar pedido” para começar.')+'</div>';return}$('orders-list').innerHTML=list.map(o=>{const isPaid=paid(o),delivered=o.status==='entregue';return '<article class="order-card">'+(photos[o.id]?'<img class="product-image" src="'+photos[o.id]+'" alt="Foto de '+esc(o.title)+'">':'<div class="image-placeholder">CAMADÊ3D</div>')+'<div class="order-content"><div class="order-title-row"><h3>'+esc(o.title)+'</h3><span class="order-number">#'+o.code+'</span></div><p class="client-name">Cliente: '+esc(o.customer_name)+'</p><div class="amount">'+money(o.amount)+'</div>'+(o.description?'<p class="description">'+esc(o.description)+'</p>':'')+'<div class="checks"><label class="check"><input type="checkbox" data-paid="'+o.id+'" '+(isPaid?'checked':'')+'> Pago</label><label class="check"><input type="checkbox" data-delivered="'+o.id+'" '+(delivered?'checked':'')+'> Entregue</label></div><div class="card-actions"><button class="mini" data-edit="'+o.id+'">Editar pedido</button></div></div></article>'}).join('');document.querySelectorAll('[data-paid]').forEach(el=>el.onchange=()=>setPaid(el.dataset.paid,el.checked));document.querySelectorAll('[data-delivered]').forEach(el=>el.onchange=()=>setDelivered(el.dataset.delivered,el.checked));document.querySelectorAll('[data-edit]').forEach(el=>el.onclick=()=>editOrder(el.dataset.edit))}
async function setPaid(id,checked){const o=orders.find(x=>x.id===id);const {error}=await supabase.from('orders').update({amount_paid:checked?o.amount:0}).eq('id',id);if(error){toast(error.message,true);return}await loadOrders();toast(checked?'Marcado como pago.':'Pagamento desmarcado.')}
async function setDelivered(id,checked){const {error}=await supabase.from('orders').update({status:checked?'entregue':'produzindo'}).eq('id',id);if(error){toast(error.message,true);return}await loadOrders();toast(checked?'Marcado como entregue.':'Entrega desmarcada.')}
function openModal(){ $('order-form').reset();$('order-id').value='';$('modal-title').textContent='Adicionar pedido';$('photo-hint').textContent='JPG, PNG ou WEBP · até 10 MB';$('order-modal').classList.remove('hidden')}
function editOrder(id){const o=orders.find(x=>x.id===id);if(!o)return;$('order-id').value=o.id;$('product-name').value=o.title;$('customer-name').value=o.customer_name;$('amount').value=o.amount;$('description').value=o.description||'';$('modal-title').textContent='Editar pedido';$('photo-hint').textContent=photos[id]?'Já existe uma foto. Selecione outra para substituir.':'JPG, PNG ou WEBP · até 10 MB';$('order-modal').classList.remove('hidden')}
$('new-order').onclick=openModal;
$('order-form').onsubmit=async e=>{e.preventDefault();const btn=$('save-order');btn.disabled=true;msg('order-msg','Salvando...');try{const id=$('order-id').value;const payload={title:$('product-name').value.trim(),customer_name:$('customer-name').value.trim(),amount:Number($('amount').value),description:$('description').value.trim()||null,record_type:'pedido',quantity:1};let orderId=id;if(id){const {error}=await supabase.from('orders').update(payload).eq('id',id);if(error)throw error}else{const {data,error}=await supabase.from('orders').insert(payload).select('id').single();if(error)throw error;orderId=data.id}
const file=$('product-photo').files[0];if(file){if(file.size>10*1024*1024)throw new Error('A foto precisa ter até 10 MB.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use uma foto JPG, PNG ou WEBP.');const path=user.id+'/'+orderId+'/'+Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const {error:uploadError}=await supabase.storage.from('camade3d-order-photos').upload(path,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;const {error:rowError}=await supabase.from('order_photos').insert({order_id:orderId,storage_path:path,caption:'Foto do produto'});if(rowError)throw rowError}
$('order-modal').classList.add('hidden');await loadOrders();toast(id?'Pedido atualizado!':'Pedido adicionado!')}catch(err){msg('order-msg',err.message||'Erro ao salvar pedido.',true)}finally{btn.disabled=false}};
$('order-search').oninput=render;$('order-filter').onchange=render;document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$('order-modal').classList.add('hidden'));$('order-modal').onclick=e=>{if(e.target===$('order-modal'))$('order-modal').classList.add('hidden')};$('logout').onclick=async()=>{await supabase.auth.signOut();location.reload()};supabase.auth.onAuthStateChange((_event,session)=>{if(!session){$('auth').classList.remove('hidden');$('app').classList.add('hidden')}});start().catch(err=>{console.error(err);$('auth').classList.remove('hidden');$('app').classList.add('hidden');msg('auth-msg',err.message||'Erro ao carregar o aplicativo.',true)});

let deferredInstallPrompt=null;
const installButton=$('install-app');
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone=window.matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  deferredInstallPrompt=event;
});
installButton?.addEventListener('click',async()=>{
  if(isStandalone){alert('O Camadê3D Manager já está instalado neste dispositivo!');return}
  if(deferredInstallPrompt){
    deferredInstallPrompt.prompt();
    const choice=await deferredInstallPrompt.userChoice;
    deferredInstallPrompt=null;
    if(choice?.outcome==='accepted') installButton.textContent='✓ Aplicativo instalado';
    return;
  }
  if(isIOS){
    alert('Para instalar no iPhone: toque em Compartilhar no Safari e escolha “Adicionar à Tela de Início”.');
  }else{
    alert('Para instalar: abra este site no Google Chrome, toque nos três pontinhos (⋮) e escolha “Instalar app” ou “Adicionar à tela inicial”.');
  }
});
window.addEventListener('appinstalled',()=>{
  installButton.textContent='✓ Aplicativo instalado';
  deferredInstallPrompt=null;
});
if ("serviceWorker" in navigator) { window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(err => console.warn("PWA indisponível:", err))); }
