import { useEffect, useMemo, useState } from 'react'
import { LayoutDashboard, Package, ShoppingCart, ArrowLeftRight, ClipboardList, ChartNoAxesCombined, Settings, Plus, Search, Bell, Menu, X, TrendingUp, Boxes, CircleAlert, Wallet, ArrowUpRight } from 'lucide-react'

const API = 'http://127.0.0.1:5000/api'
const money = value => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default function App() {
  let [page, setPage] = useState('Visão geral')
  let [products, setProducts] = useState([])
  let [dashboard, setDashboard] = useState(null)
  let [sales, setSales] = useState([])
  let [movements, setMovements] = useState([])
  let [search, setSearch] = useState('')
  let [notice, setNotice] = useState('')
  let [showProduct, setShowProduct] = useState(false)
  let [showSale, setShowSale] = useState(false)
  let [showMovement, setShowMovement] = useState(false)
  let [busy, setBusy] = useState(false)

  async function api(path, options = {}) {
    let response = await fetch(API + path, { headers: { 'Content-Type': 'application/json' }, ...options })
    let data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Não foi possível concluir a operação.')
    return data
  }
  async function refresh() {
    try {
      let [p, d, s, m] = await Promise.all([api('/products'), api('/dashboard'), api('/sales'), api('/movements')])
      setProducts(p); setDashboard(d); setSales(s); setMovements(m)
    } catch (e) { setNotice('Não foi possível conectar à API. Inicie o backend Flask. ' + e.message) }
  }
  useEffect(() => { refresh() }, [])
  function flash(message) { setNotice(message); setTimeout(() => setNotice(''), 3500) }
  let filtered = useMemo(() => products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())), [products, search])
  const nav = [
    ['Visão geral', LayoutDashboard], ['Produtos', Package], ['Vendas', ShoppingCart],
    ['Movimentações', ArrowLeftRight], ['Reposição', ClipboardList], ['Resultados', ChartNoAxesCombined], ['Configurações', Settings]
  ]
  const low = dashboard?.low_stock || []
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">g</span><span>giro<sup>®</sup></span></div>
      <div className="store"><div className="store-avatar">M</div><div><b>Mercearia da Vila</b><small>Loja de demonstração</small></div></div>
      <p className="side-label">SEU NEGÓCIO</p>
      <nav>{nav.map(([label, Icon]) => <button key={label} className={page === label ? 'nav-item active' : 'nav-item'} onClick={() => setPage(label)}><Icon size={18}/><span>{label}</span>{label === 'Reposição' && low.length > 0 && <em>{low.length}</em>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="profile">M</div><div><b>Marina</b><small>Explorando o Giro</small></div><span className="dots">•••</span></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="mobile-menu" onClick={() => document.querySelector('.sidebar').classList.toggle('open')}><Menu/></button><div className="crumb">Painel do negócio <span>/</span> {page}</div><div className="top-actions"><span className="demo-tag">DEMO</span><button className="icon-btn" onClick={() => setPage('Reposição')} aria-label="Alertas"><Bell size={19}/>{low.length > 0 && <i/>}</button><div className="profile">M</div></div></header>
      <section className="content">
        <div className="page-heading"><div><p className="eyebrow">TUDO SOB CONTROLE</p><h1>{page === 'Visão geral' ? 'Seu negócio, de perto.' : page}</h1><p className="subtitle">{page === 'Visão geral' ? 'Um olhar para o que move a sua loja.' : descriptions[page]}</p></div><div className="heading-actions">{page === 'Produtos' && <button className="primary" onClick={() => setShowProduct(true)}><Plus size={17}/> Novo produto</button>}{page === 'Vendas' && <button className="primary" onClick={() => setShowSale(true)}><Plus size={17}/> Nova venda</button>}{page === 'Movimentações' && <button className="primary" onClick={() => setShowMovement(true)}><Plus size={17}/> Registrar movimento</button>}</div></div>
        {notice && <div className="notice" onClick={() => setNotice('')}>{notice}<X size={16}/></div>}
        {page === 'Visão geral' && <Dashboard data={dashboard} low={low} sales={sales} money={money} setPage={setPage}/>}
        {page === 'Produtos' && <><div className="toolbar"><div className="search"><Search size={17}/><input placeholder="Buscar produto..." value={search} onChange={e => setSearch(e.target.value)}/></div><span>{filtered.length} produtos</span></div><ProductTable products={filtered} money={money}/></>}
        {page === 'Vendas' && <><div className="section-head"><h2>Vendas recentes</h2><span>{sales.length} registros</span></div><SalesTable sales={sales} money={money}/></>}
        {page === 'Movimentações' && <><div className="section-head"><h2>Histórico de estoque</h2><span>Últimos registros</span></div><MovementTable rows={movements}/></>}
        {page === 'Reposição' && <><div className="section-head"><h2>Produtos que precisam de atenção</h2><span>{low.length} alertas</span></div>{low.length ? <ProductTable products={low} money={money}/> : <div className="empty">Tudo certo! Nenhum produto precisa de reposição.</div>}</>}
        {page === 'Resultados' && <><div className="metrics"><Metric icon={Wallet} label="Vendas registradas" value={money(dashboard?.total_sales)}/><Metric icon={TrendingUp} label="Lucro bruto estimado" value={money(dashboard?.gross_profit)}/><Metric icon={ShoppingCart} label="Ticket médio" value={money(dashboard?.average_ticket)}/></div><SalesTable sales={sales} money={money}/></>}
        {page === 'Configurações' && <div className="panel settings"><h2>Configurações da loja</h2><p>Esta versão é uma reconstrução inicial. As configurações de perfil e loja serão adicionadas em uma próxima etapa.</p><div className="setting-row"><span>Nome da loja</span><b>Mercearia da Vila</b></div><div className="setting-row"><span>Ambiente</span><b> demonstração local</b></div></div>}
      </section>
      <footer>giro <span>·</span> Seu comércio em movimento.</footer>
    </main>
    {showProduct && <Modal title="Adicionar produto" close={() => setShowProduct(false)}><ProductForm save={async data => { await api('/products', {method:'POST', body:JSON.stringify(data)}); setShowProduct(false); await refresh(); flash('Produto cadastrado com sucesso.') }}/></Modal>}
    {showSale && <Modal title="Registrar nova venda" close={() => setShowSale(false)}><SaleForm products={products} save={async data => { await api('/sales', {method:'POST', body:JSON.stringify(data)}); setShowSale(false); await refresh(); flash('Venda registrada e estoque atualizado.') }}/></Modal>}
    {showMovement && <Modal title="Movimentar estoque" close={() => setShowMovement(false)}><MovementForm products={products} save={async data => { await api('/movements', {method:'POST', body:JSON.stringify(data)}); setShowMovement(false); await refresh(); flash('Movimentação registrada.') }}/></Modal>}
  </div>
}

const descriptions = {'Produtos':'Cadastre e acompanhe os itens da sua loja.','Vendas':'Registre vendas e acompanhe o histórico.','Movimentações':'Entradas e saídas de produtos no estoque.','Reposição':'Acompanhe os itens abaixo do estoque mínimo.','Resultados':'Acompanhe vendas e lucro bruto estimado.','Configurações':'Preferências e informações do seu negócio.'}
function Metric({icon:Icon,label,value,sub}) { return <div className="metric"><div className="metric-top"><span>{label}</span><div className="metric-icon"><Icon size={18}/></div></div><strong>{value ?? '—'}</strong>{sub && <small>{sub}</small>}</div> }
function Dashboard({data,low,sales,money,setPage}) {
  return <><div className="metrics"><Metric icon={Wallet} label="Vendas no período" value={money(data?.total_sales)} sub={`${data?.sales_count ?? 0} vendas registradas`}/><Metric icon={TrendingUp} label="Lucro bruto" value={money(data?.gross_profit)} sub="Estimativa com base no custo cadastrado"/><Metric icon={ShoppingCart} label="Ticket médio" value={money(data?.average_ticket)} sub="Valor médio por venda"/><Metric icon={Boxes} label="Valor em estoque" value={money(data?.inventory_value)} sub={`${data?.units ?? 0} unidades · a preço de custo`}/></div>
    <div className="dashboard-grid"><div className="panel chart-panel"><div className="panel-heading"><div><h2>O ritmo das vendas</h2><p>Cada dia conta para o seu negócio.</p></div><span className="period">Histórico</span></div><div className="chart-empty"><ChartNoAxesCombined size={28}/><span>Registre vendas para acompanhar seus resultados.</span></div><button className="text-link" onClick={() => setPage('Resultados')}>Ver resultados <ArrowUpRight size={15}/></button></div>
    <div className="panel stock-panel"><div className="panel-heading"><div><h2>De olho no estoque</h2><p>{low.length} produtos precisam de atenção.</p></div><span className="alert-count">{low.length}</span></div>{low.slice(0,4).map(p => <div className="stock-line" key={p.id}><div><b>{p.name}</b><small>{p.stock === 0 ? 'Acabou no estoque' : `${p.stock} un. restantes`} · mín. {p.min_stock}</small></div><CircleAlert size={17} className="warning"/></div>)}{!low.length && <div className="empty compact">Nenhum alerta no momento.</div>}<button className="text-link" onClick={() => setPage('Reposição')}>Organizar reposição <ArrowUpRight size={15}/></button></div></div>
    <div className="panel recent"><div className="panel-heading"><div><h2>Últimas vendas</h2><p>Movimentações mais recentes.</p></div><button className="text-link" onClick={() => setPage('Vendas')}>Ver todas <ArrowUpRight size={15}/></button></div><SalesTable sales={sales.slice(0,5)} money={money}/></div></>
}
function ProductTable({products,money}) { return <div className="table-wrap"><table><thead><tr><th>Produto</th><th>Categoria</th><th>Preço</th><th>Custo</th><th>Estoque</th><th>Status</th></tr></thead><tbody>{products.map(p=><tr key={p.id}><td><b>{p.name}</b></td><td>{p.category}</td><td>{money(p.price)}</td><td>{money(p.cost)}</td><td>{p.stock} un.</td><td><span className={p.stock<=p.min_stock?'status warn':'status good'}>{p.stock<=p.min_stock?'Repor':'Normal'}</span></td></tr>)}</tbody></table>{!products.length && <div className="empty">Nenhum produto encontrado.</div>}</div> }
function SalesTable({sales,money}) { return <div className="table-wrap"><table><thead><tr><th>Venda</th><th>Data</th><th>Pagamento</th><th>Total</th><th>Status</th></tr></thead><tbody>{sales.map(s=><tr key={s.id}><td><b>#{String(s.id).padStart(4,'0')}</b></td><td>{new Date(s.created_at).toLocaleString('pt-BR')}</td><td>{s.payment}</td><td><b>{money(s.total)}</b></td><td><span className="status good">Concluída</span></td></tr>)}</tbody></table>{!sales.length && <div className="empty">Ainda não há vendas registradas.</div>}</div> }
function MovementTable({rows}) { return <div className="table-wrap"><table><thead><tr><th>Produto</th><th>Tipo</th><th>Quantidade</th><th>Observação</th><th>Data</th></tr></thead><tbody>{rows.map(m=><tr key={m.id}><td><b>{m.product_name}</b></td><td>{m.kind}</td><td>{m.quantity} un.</td><td>{m.note}</td><td>{new Date(m.created_at).toLocaleString('pt-BR')}</td></tr>)}</tbody></table>{!rows.length && <div className="empty">Nenhuma movimentação registrada.</div>}</div> }
function Modal({title,close,children}) { return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={close}><X/></button></div>{children}</div></div> }
function Field({label,children}) { return <label className="field"><span>{label}</span>{children}</label> }
function ProductForm({save}) { let [form,setForm]=useState({name:'',category:'Geral',price:'',cost:'',stock:'0',min_stock:'0'}); let [error,setError]=useState(''); function change(e){setForm({...form,[e.target.name]:e.target.value})} async function submit(e){e.preventDefault();try{await save({...form,price:Number(form.price),cost:Number(form.cost),stock:Number(form.stock),min_stock:Number(form.min_stock)})}catch(x){setError(x.message)}} return <form onSubmit={submit}><Field label="Nome"><input name="name" value={form.name} onChange={change} required/></Field><Field label="Categoria"><input name="category" value={form.category} onChange={change}/></Field><div className="form-grid">{['price','cost','stock','min_stock'].map(k=><Field key={k} label={{price:'Preço de venda (R$)',cost:'Custo (R$)',stock:'Estoque atual',min_stock:'Estoque mínimo'}[k]}><input type="number" min="0" step={k==='price'||k==='cost'?'0.01':'1'} name={k} value={form[k]} onChange={change} required/></Field>)}</div>{error&&<p className="form-error">{error}</p>}<button className="primary full">Salvar produto</button></form> }
function SaleForm({products,save}) { let [pid,setPid]=useState(products[0]?.id||''); let [qty,setQty]=useState(1); let [payment,setPayment]=useState('Pix'); let [error,setError]=useState(''); async function submit(e){e.preventDefault();try{await save({items:[{product_id:Number(pid),quantity:Number(qty)}],payment})}catch(x){setError(x.message)}} return <form onSubmit={submit}><Field label="Produto"><select value={pid} onChange={e=>setPid(e.target.value)} required>{products.map(p=><option key={p.id} value={p.id}>{p.name} · {p.stock} un.</option>)}</select></Field><Field label="Quantidade"><input type="number" min="1" value={qty} onChange={e=>setQty(e.target.value)} required/></Field><Field label="Pagamento"><select value={payment} onChange={e=>setPayment(e.target.value)}><option>Pix</option><option>Dinheiro</option><option>Cartão de débito</option><option>Cartão de crédito</option></select></Field>{error&&<p className="form-error">{error}</p>}<button className="primary full" disabled={!products.length}>Concluir venda</button></form> }
function MovementForm({products,save}) { let [form,setForm]=useState({product_id:products[0]?.id||'',kind:'Entrada',quantity:1,note:''}); let [error,setError]=useState(''); function change(e){setForm({...form,[e.target.name]:e.target.value})} async function submit(e){e.preventDefault();try{await save({...form,product_id:Number(form.product_id),quantity:Number(form.quantity)})}catch(x){setError(x.message)}} return <form onSubmit={submit}><Field label="Produto"><select name="product_id" value={form.product_id} onChange={change}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Tipo"><select name="kind" value={form.kind} onChange={change}><option>Entrada</option><option>Saída</option></select></Field><Field label="Quantidade"><input name="quantity" type="number" min="1" value={form.quantity} onChange={change}/></Field><Field label="Observação"><input name="note" value={form.note} onChange={change}/></Field>{error&&<p className="form-error">{error}</p>}<button className="primary full">Registrar</button></form> }
