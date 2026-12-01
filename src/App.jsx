import React, { useEffect, useMemo, useState } from 'react';

const KEY = 'savdo-system-multi-warehouse-client-v1';
const categoryNames = ['AKSESSUAR','ARMATURA','AVTOMATIKA','BOYLER','DIMAXOD','FILTR','GAZ','IZOLYATSIYA','KANALIZATSIYA','KATYOL','KONVEKTOR','LATUN FITING','NASOS','NERJAVEYKA','POLUV','PPR','PRESS FITING','RADIATOR','RASHBAK','SANTEXNIKA','SHLANG','VENTILYATSIYA'];
const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const fmt = n => Number(n || 0).toLocaleString('uz-UZ');
const when = d => new Date(d).toLocaleString('uz-UZ');
const blank = () => ({ categories: categoryNames.map(n=>({id:n,name:n})), warehouses: [], products: [], clients: [], transactions: [] });

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.warehouses) && Array.isArray(d.products)) return {...blank(), ...d};
  } catch {}
  return blank();
}

export default function App() {
  const [db,setDb] = useState(load);
  const [tab,setTab] = useState('products');
  const [search,setSearch] = useState('');
  const [expanded,setExpanded] = useState({});
  const [modal,setModal] = useState('');
  const [notice,setNotice] = useState('');
  const [warehouseForm,setWarehouseForm] = useState({name:'',address:''});
  const [clientForm,setClientForm] = useState({name:'',phone:'',note:''});
  const [productForm,setProductForm] = useState({categoryId:categoryNames[0],code:'',name:'',unit:'dona',price:'',warehouseId:''});
  const [moveForm,setMoveForm] = useState({warehouseId:'',clientId:'',productId:'',qty:'',price:''});

  useEffect(()=>{ localStorage.setItem(KEY,JSON.stringify(db)); },[db]);

  const getQty = (productId, warehouseId) => db.transactions.reduce((sum,t)=>{
    if (t.productId !== productId || t.warehouseId !== warehouseId || t.cancelled) return sum;
    if (t.type === 'PURCHASE' || t.type === 'SALE_CANCEL') return sum + t.qty;
    if (t.type === 'SALE' || t.type === 'PURCHASE_CANCEL') return sum - t.qty;
    return sum;
  },0);

  const stockTotal = productId => db.warehouses.reduce((s,w)=>s+getQty(productId,w.id),0);
  const filteredProducts = useMemo(()=>{
    const q=search.trim().toLowerCase();
    return db.products.filter(p=>!q || `${p.code} ${p.name} ${db.categories.find(c=>c.id===p.categoryId)?.name||''}`.toLowerCase().includes(q));
  },[db,search]);

  function addWarehouse(e){
    e.preventDefault();
    if(!warehouseForm.name.trim()){setNotice('Sklad nomini kiriting.');return;}
    setDb(d=>({...d,warehouses:[...d.warehouses,{id:uid(),name:warehouseForm.name.trim(),address:warehouseForm.address.trim(),createdAt:new Date().toISOString()}]}));
    setWarehouseForm({name:'',address:''});setModal('');setNotice('Sklad qo‘shildi.');
  }
  function addClient(e){
    e.preventDefault();
    if(!clientForm.name.trim()){setNotice('Klient nomini kiriting.');return;}
    setDb(d=>({...d,clients:[...d.clients,{id:uid(),name:clientForm.name.trim(),phone:clientForm.phone.trim(),note:clientForm.note.trim(),createdAt:new Date().toISOString()}]}));
    setClientForm({name:'',phone:'',note:''});setModal('');setNotice('Klient qo‘shildi.');
  }
  function addProduct(e){
    e.preventDefault();
    if(!productForm.code.trim()||!productForm.name.trim()){setNotice('Tovar kodi va nomini kiriting.');return;}
    if(db.products.some(p=>p.code.toLowerCase()===productForm.code.trim().toLowerCase())){setNotice('Bu tovar kodi oldin kiritilgan.');return;}
    setDb(d=>({...d,products:[...d.products,{id:uid(),categoryId:productForm.categoryId,code:productForm.code.trim(),name:productForm.name.trim(),unit:productForm.unit,price:Number(productForm.price)||0,createdAt:new Date().toISOString()}]}));
    setProductForm({categoryId:categoryNames[0],code:'',name:'',unit:'dona',price:'',warehouseId:''});setModal('');setNotice('Tovar qo‘shildi. Endi ZAKUP orqali skladga kirim qiling.');
  }
  function addMovement(type,e){
    e.preventDefault();
    const qty=Number(moveForm.qty), price=Number(moveForm.price)||0;
    if(!moveForm.productId||!moveForm.warehouseId||!Number.isInteger(qty)||qty<1){setNotice('Sklad, tovar va miqdorni to‘g‘ri tanlang.');return;}
    const available=getQty(moveForm.productId,moveForm.warehouseId);
    if(type==='SALE' && qty>available){setNotice(`Skladda yetarli tovar yo‘q. Qoldiq: ${available}`);return;}
    const product=db.products.find(p=>p.id===moveForm.productId);
    const client=db.clients.find(c=>c.id===moveForm.clientId);
    setDb(d=>({...d,transactions:[...d.transactions,{
      id:uid(),type,productId:moveForm.productId,productName:product?.name||'',productCode:product?.code||'',
      warehouseId:moveForm.warehouseId,warehouseName:d.warehouses.find(w=>w.id===moveForm.warehouseId)?.name||'',
      clientId:moveForm.clientId||'',clientName:client?.name||'—',qty,price,total:qty*price,
      date:new Date().toISOString(),cancelled:false
    }]}));
    setMoveForm({warehouseId:moveForm.warehouseId,clientId:'',productId:'',qty:'',price:''});
    setModal('');setNotice(type==='PURCHASE'?'Xarid saqlandi. Tovar skladga qo‘shildi.':'Sotuv saqlandi. Tovar sklad qoldig‘idan ayrildi.');
  }
  function cancelTransaction(tx){
    if(tx.cancelled){setNotice('Bu amal oldin bekor qilingan.');return;}
    const reverseType=tx.type==='PURCHASE'?'PURCHASE_CANCEL':'SALE_CANCEL';
    if(reverseType==='PURCHASE_CANCEL' && getQty(tx.productId,tx.warehouseId)<tx.qty){setNotice('Xaridni bekor qilib bo‘lmaydi: bu tovarning hammasi skladta qolmagan. Avval tegishli sotuvni bekor qiling yoki qoldiqni tekshiring.');return;}
    setDb(d=>({...d,transactions:[
      ...d.transactions.map(t=>t.id===tx.id?{...t,cancelled:true}:t),
      {...tx,id:uid(),type:reverseType,date:new Date().toISOString(),cancelled:false,originalId:tx.id}
    ]}));
    setNotice('Bekor qilish amali tarixga yozildi va sklad qoldig‘i yangilandi.');
  }
  function openMovement(type){
    if(!db.warehouses.length){setNotice('Avval SKLAD bo‘limidan sklad qo‘shing.');setTab('warehouses');return;}
    if(!db.products.length){setNotice('Avval TOVARLAR bo‘limidan tovar qo‘shing.');setTab('products');return;}
    setMoveForm({warehouseId:db.warehouses[0].id,clientId:'',productId:db.products[0].id,qty:'',price:''});
    setModal(type);
  }
  const tabItems=[['products','TOVARLAR'],['warehouses','SKLAD'],['clients','KLIENTLAR'],['stock','OMBOR QOLDIG‘I'],['history','TARIX']];
  const activeTransactions=[...db.transactions].filter(t=>!t.cancelled).sort((a,b)=>b.date.localeCompare(a.date));

  return <div className="app">
    <header className="topbar"><div className="brand"><span className="brand-icon">T</span><div><b>Thermo Climat</b><small>Ombor va savdo boshqaruvi</small></div></div><div className="top-right"><span className="online"></span> Tizim faol <span className="user">Admin</span></div></header>
    <nav className="main-nav">{tabItems.map(([id,label])=><button key={id} className={tab===id?'active':''} onClick={()=>{setTab(id);setSearch('');setNotice('')}}>{label}</button>)}</nav>
    <main className="workspace">
      <div className="window-title">▤　{tab==='products'?'Список товаров':tab==='warehouses'?'Список складов':tab==='clients'?'Список клиентов':tab==='stock'?'Остатки на складе':'История операций'}<span className="window-actions">—　□　×</span></div>
      <section className="toolbar"><label>Поиск</label><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Qidirish..." /><span className="toolbar-count">{db.warehouses.length} sklad · {db.products.length} tovar · {db.clients.length} klient</span></section>

      {tab==='products' && <section className="table-frame"><table><thead><tr><th className="number">№</th><th>Kod tovar</th><th>Наименование</th><th>Kategoriya</th><th>Birlik</th><th>Jami qoldiq</th></tr></thead><tbody>
        {filteredProducts.map((p,i)=><tr key={p.id}><td className="number">{i+1}</td><td>{p.code}</td><td>{p.name}</td><td>{db.categories.find(c=>c.id===p.categoryId)?.name||'—'}</td><td>{p.unit}</td><td>{fmt(stockTotal(p.id))}</td></tr>)}
        {!filteredProducts.length&&<tr><td colSpan="6" className="empty">Tovar yo‘q. «Yangi tovar» tugmasi orqali qo‘shing.</td></tr>}
      </tbody></table></section>}

      {tab==='warehouses' && <section className="table-frame"><table><thead><tr><th className="number">№</th><th>Sklad nomi</th><th>Manzil / Izoh</th><th>Tovar turi</th><th>Jami miqdor</th></tr></thead><tbody>
        {db.warehouses.filter(w=>`${w.name} ${w.address}`.toLowerCase().includes(search.toLowerCase())).map((w,i)=>{const ps=db.products.filter(p=>getQty(p.id,w.id)!==0);return <tr key={w.id}><td className="number">{i+1}</td><td><b>{w.name}</b></td><td>{w.address||'—'}</td><td>{ps.length}</td><td>{fmt(ps.reduce((s,p)=>s+getQty(p.id,w.id),0))}</td></tr>})}
        {!db.warehouses.length&&<tr><td colSpan="5" className="empty">Hozircha sklad yo‘q. «Sklad qo‘shish» tugmasini bosing.</td></tr>}
      </tbody></table></section>}

      {tab==='clients' && <section className="table-frame"><table><thead><tr><th className="number">№</th><th>Klient nomi</th><th>Telefon</th><th>Izoh</th><th>Savdo soni</th><th>Jami summa</th></tr></thead><tbody>
        {db.clients.filter(c=>`${c.name} ${c.phone} ${c.note}`.toLowerCase().includes(search.toLowerCase())).map((c,i)=>{const sales=db.transactions.filter(t=>t.clientId===c.id&&t.type==='SALE');return <tr key={c.id}><td className="number">{i+1}</td><td><b>{c.name}</b></td><td>{c.phone||'—'}</td><td>{c.note||'—'}</td><td>{sales.length}</td><td>{fmt(sales.reduce((s,t)=>s+t.total,0))} so‘m</td></tr>})}
        {!db.clients.length&&<tr><td colSpan="6" className="empty">Klientlar hali qo‘shilmagan.</td></tr>}
      </tbody></table></section>}

      {tab==='stock' && <section className="table-frame"><table><thead><tr><th className="number">№</th><th>Sklad</th><th>Kod</th><th>Tovar nomi</th><th>Kirim</th><th>Chiqim</th><th>Qoldiq</th></tr></thead><tbody>
        {db.warehouses.flatMap(w=>db.products.map(p=>({w,p,qty:getQty(p.id,w.id)})).filter(x=>x.qty!==0||!search)).filter(x=>`${x.w.name} ${x.p.name} ${x.p.code}`.toLowerCase().includes(search.toLowerCase())).map(({w,p,qty},i)=>{
          const incoming=db.transactions.filter(t=>t.productId===p.id&&t.warehouseId===w.id&&!t.cancelled&&['PURCHASE','SALE_CANCEL'].includes(t.type)).reduce((s,t)=>s+t.qty,0);
          const outgoing=db.transactions.filter(t=>t.productId===p.id&&t.warehouseId===w.id&&!t.cancelled&&['SALE','PURCHASE_CANCEL'].includes(t.type)).reduce((s,t)=>s+t.qty,0);
          return <tr key={w.id+p.id}><td className="number">{i+1}</td><td>{w.name}</td><td>{p.code}</td><td>{p.name}</td><td>{fmt(incoming)}</td><td>{fmt(outgoing)}</td><td><b>{fmt(qty)} {p.unit}</b></td></tr>;
        })}
        {!db.warehouses.length&&<tr><td colSpan="7" className="empty">Avval sklad qo‘shing.</td></tr>}
      </tbody></table></section>}

      {tab==='history' && <section className="table-frame"><table><thead><tr><th className="number">№</th><th>Sana</th><th>Amal</th><th>Sklad</th><th>Tovar</th><th>Klient</th><th>Miqdor</th><th>Summa</th><th>Holat</th><th></th></tr></thead><tbody>
        {[...db.transactions].filter(t=>`${t.productName} ${t.productCode} ${t.warehouseName} ${t.clientName}`.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date)).map((t,i)=><tr key={t.id} className={t.cancelled?'cancelled':''}><td className="number">{i+1}</td><td>{when(t.date)}</td><td>{({PURCHASE:'ZAKUP',SALE:'PRODAJA',PURCHASE_CANCEL:'OTMENA ZAKUP',SALE_CANCEL:'OTMENA PRODAJA'})[t.type]}</td><td>{t.warehouseName}</td><td>{t.productName} ({t.productCode})</td><td>{t.clientName}</td><td>{fmt(t.qty)}</td><td>{fmt(t.total)} so‘m</td><td>{t.cancelled?'Bekor qilingan':'Faol'}</td><td>{!t.cancelled&&['PURCHASE','SALE'].includes(t.type)&&<button className="tiny" onClick={()=>cancelTransaction(t)}>Bekor</button>}</td></tr>)}
        {!db.transactions.length&&<tr><td colSpan="10" className="empty">Hozircha operatsiyalar yo‘q.</td></tr>}
      </tbody></table></section>}

      <footer className="bottom-bar"><div className="left-buttons">
        {tab==='products'&&<button className="dark" onClick={()=>{setProductForm({categoryId:categoryNames[0],code:'',name:'',unit:'dona',price:'',warehouseId:''});setModal('product')}}>+ Yangi tovar</button>}
        {tab==='warehouses'&&<button className="dark" onClick={()=>setModal('warehouse')}>+ Sklad qo‘shish</button>}
        {tab==='clients'&&<button className="dark" onClick={()=>setModal('client')}>+ Klient qo‘shish</button>}
        {tab==='stock'&&<button className="muted" onClick={()=>setTab('warehouses')}>Skladlarni ko‘rish</button>}
        {tab==='history'&&<button className="muted" onClick={()=>setSearch('')}>Filtrni tozalash</button>}
      </div><div className="right-buttons">
        <button className="dark" onClick={()=>openMovement('PURCHASE')}>ZAKUP</button>
        <button className="dark" onClick={()=>openMovement('SALE')}>PRODAJA</button>
      </div></footer>
    </main>
    {notice&&<div className="notice" onClick={()=>setNotice('')}>{notice}　×</div>}

    {modal==='warehouse'&&<div className="overlay" onMouseDown={()=>setModal('')}><form className="modal" onSubmit={addWarehouse} onMouseDown={e=>e.stopPropagation()}><ModalHead title="Yangi sklad qo‘shish" close={()=>setModal('')}/><label>Sklad nomi<input autoFocus value={warehouseForm.name} onChange={e=>setWarehouseForm({...warehouseForm,name:e.target.value})} placeholder="Masalan: Asosiy sklad" /></label><label>Manzil yoki izoh<input value={warehouseForm.address} onChange={e=>setWarehouseForm({...warehouseForm,address:e.target.value})} placeholder="Ixtiyoriy" /></label><ModalButtons close={()=>setModal('')}/></form></div>}
    {modal==='client'&&<div className="overlay" onMouseDown={()=>setModal('')}><form className="modal" onSubmit={addClient} onMouseDown={e=>e.stopPropagation()}><ModalHead title="Yangi klient qo‘shish" close={()=>setModal('')}/><label>Klient nomi<input autoFocus value={clientForm.name} onChange={e=>setClientForm({...clientForm,name:e.target.value})} placeholder="Ism yoki firma nomi" /></label><label>Telefon<input value={clientForm.phone} onChange={e=>setClientForm({...clientForm,phone:e.target.value})} placeholder="+998..." /></label><label>Izoh<input value={clientForm.note} onChange={e=>setClientForm({...clientForm,note:e.target.value})} placeholder="Ixtiyoriy" /></label><ModalButtons close={()=>setModal('')}/></form></div>}
    {modal==='product'&&<div className="overlay" onMouseDown={()=>setModal('')}><form className="modal" onSubmit={addProduct} onMouseDown={e=>e.stopPropagation()}><ModalHead title="Yangi tovar qo‘shish" close={()=>setModal('')}/><label>Kategoriya<select value={productForm.categoryId} onChange={e=>setProductForm({...productForm,categoryId:e.target.value})}>{db.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Tovar kodi<input value={productForm.code} onChange={e=>setProductForm({...productForm,code:e.target.value})} placeholder="NAS-001"/></label><label>Tovar nomi<input value={productForm.name} onChange={e=>setProductForm({...productForm,name:e.target.value})} placeholder="Tovar nomi"/></label><div className="two-fields"><label>Birlik<select value={productForm.unit} onChange={e=>setProductForm({...productForm,unit:e.target.value})}><option>dona</option><option>metr</option><option>kg</option><option>quti</option><option>komplekt</option></select></label><label>Narxi (so‘m)<input type="number" min="0" value={productForm.price} onChange={e=>setProductForm({...productForm,price:e.target.value})} placeholder="0"/></label></div><ModalButtons close={()=>setModal('')}/></form></div>}
    {(modal==='PURCHASE'||modal==='SALE')&&<div className="overlay" onMouseDown={()=>setModal('')}><form className="modal" onSubmit={e=>addMovement(modal,e)} onMouseDown={e=>e.stopPropagation()}><ModalHead title={modal==='PURCHASE'?'ZAKUP — skladga kirim':'PRODAJA — skladdan chiqim'} close={()=>setModal('')}/><label>Sklad<select value={moveForm.warehouseId} onChange={e=>setMoveForm({...moveForm,warehouseId:e.target.value})}>{db.warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label><label>Tovar<select value={moveForm.productId} onChange={e=>setMoveForm({...moveForm,productId:e.target.value})}>{db.products.map(p=><option key={p.id} value={p.id}>{p.code} — {p.name} (qoldiq: {getQty(p.id,moveForm.warehouseId)} {p.unit})</option>)}</select></label><label>Klient (ixtiyoriy)<select value={moveForm.clientId} onChange={e=>setMoveForm({...moveForm,clientId:e.target.value})}><option value="">Klientsiz</option>{db.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><div className="two-fields"><label>Miqdori<input autoFocus type="number" min="1" step="1" value={moveForm.qty} onChange={e=>setMoveForm({...moveForm,qty:e.target.value})} placeholder="0"/></label><label>Narxi (so‘m)<input type="number" min="0" value={moveForm.price} onChange={e=>setMoveForm({...moveForm,price:e.target.value})} placeholder="0"/></label></div><div className="modal-buttons"><button type="button" className="cancel" onClick={()=>setModal('')}>Bekor qilish</button><button className="save" type="submit">Saqlash</button></div></form></div>}
  </div>;
}
function ModalHead({title,close}){return <div className="modal-title"><div><small>SAVDO SYSTEM</small><h2>{title}</h2></div><button type="button" className="close" onClick={close}>×</button></div>}
function ModalButtons({close}){return <div className="modal-buttons"><button type="button" className="cancel" onClick={close}>Bekor qilish</button><button className="save" type="submit">Saqlash</button></div>}
