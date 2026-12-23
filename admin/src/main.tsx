import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, ArrowRight, ArrowUpRight, Bell, Check, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, Clock3, Download, Ellipsis, Filter, Leaf, LogOut,
  Menu, Search, ShieldCheck, ShoppingBag, SlidersHorizontal, Store, Users, X,
} from './icons';
import './style.css';
import { CampaignCreate, CampaignsPage, OrdersPage, PartnerDetail, PartnersPage, campaignSeed, partnerSeed } from './partner-flows';
import { ContentPage, ImpactPage, ReportsPage, SettingsPage, VouchersPage } from './admin-ops';

type Page = 'login' | 'overview' | 'users' | 'user-detail' | 'stores' | 'partners' | 'partner-detail' | 'orders' | 'campaigns' | 'campaign-create' | 'reports' | 'vouchers' | 'impact' | 'content' | 'settings';
type Role = 'Tất cả' | 'Người mua' | 'Cửa hàng' | 'Tình nguyện viên';
type UserStatus = 'Hoạt động' | 'Chờ xác minh' | 'Đã khóa';
type UserRow = { id: string; name: string; email: string; role: Exclude<Role, 'Tất cả'>; phone: string; orders: number; joined: string; status: UserStatus; area: string };
type StoreRow = { id: string; name: string; kind: string; area: string; bags: number; rating: number; revenue: number; status: 'Hoạt động' | 'Chờ duyệt' | 'Tạm dừng' };

const seedUsers: UserRow[] = [
  { id: 'U-1024', name: 'Hoàng Phi Hùng', email: 'hung.hoang@email.com', role: 'Người mua', phone: '0905 123 456', orders: 42, joined: '12/03/2025', status: 'Hoạt động', area: 'Hải Châu' },
  { id: 'U-1023', name: 'Trần Quốc Bảo', email: 'bao.tran@email.com', role: 'Tình nguyện viên', phone: '0935 210 456', orders: 18, joined: '03/03/2025', status: 'Hoạt động', area: 'Sơn Trà' },
  { id: 'U-1022', name: 'Nguyễn Thu Hà', email: 'ha.nguyen@email.com', role: 'Cửa hàng', phone: '0901 456 789', orders: 186, joined: '22/02/2025', status: 'Chờ xác minh', area: 'Thanh Khê' },
  { id: 'U-1021', name: 'Lê Minh Anh', email: 'anh.le@email.com', role: 'Người mua', phone: '0981 333 210', orders: 28, joined: '19/02/2025', status: 'Hoạt động', area: 'Ngũ Hành Sơn' },
  { id: 'U-1020', name: 'Phạm Gia Linh', email: 'linh.pham@email.com', role: 'Cửa hàng', phone: '0914 888 520', orders: 96, joined: '14/02/2025', status: 'Hoạt động', area: 'Liên Chiểu' },
  { id: 'U-1019', name: 'Võ Thanh Tâm', email: 'tam.vo@email.com', role: 'Tình nguyện viên', phone: '0977 230 118', orders: 11, joined: '05/02/2025', status: 'Đã khóa', area: 'Cẩm Lệ' },
  { id: 'U-1018', name: 'Đặng Nhật Nam', email: 'nam.dang@email.com', role: 'Người mua', phone: '0906 775 432', orders: 9, joined: '28/01/2025', status: 'Hoạt động', area: 'Hải Châu' },
  { id: 'U-1017', name: 'Bùi Ngọc Mai', email: 'mai.bui@email.com', role: 'Cửa hàng', phone: '0933 145 672', orders: 74, joined: '20/01/2025', status: 'Hoạt động', area: 'Sơn Trà' },
];

const seedStores: StoreRow[] = [
  { id: 'S-208', name: 'Bánh Mì Cô Sen', kind: 'Bánh mì', area: 'Hải Châu', bags: 986, rating: 4.7, revenue: 21_300_000, status: 'Hoạt động' },
  { id: 'S-207', name: 'Cơm Niêu Nhà Xanh', kind: 'Quán cơm', area: 'Hải Châu', bags: 742, rating: 4.6, revenue: 19_870_000, status: 'Hoạt động' },
  { id: 'S-206', name: 'Rau Sạch Túy Loan', kind: 'Rau củ', area: 'Thanh Khê', bags: 530, rating: 4.9, revenue: 12_450_000, status: 'Hoạt động' },
  { id: 'S-205', name: 'Bánh Ngọt Mỹ Khê', kind: 'Tiệm bánh', area: 'Hòa Vang', bags: 488, rating: 4.9, revenue: 15_200_000, status: 'Chờ duyệt' },
  { id: 'S-204', name: 'Bánh Kem Hồng', kind: 'Tiệm bánh', area: 'Liên Chiểu', bags: 210, rating: 4.5, revenue: 5_600_000, status: 'Hoạt động' },
  { id: 'S-203', name: 'GreenMart Sơn Trà', kind: 'Siêu thị', area: 'Ngũ Hành Sơn', bags: 1502, rating: 4.6, revenue: 44_900_000, status: 'Hoạt động' },
  { id: 'S-202', name: 'Cơm Xưa Thanh Khê', kind: 'Quán cơm', area: 'Sơn Trà', bags: 64, rating: 3.2, revenue: 1_120_000, status: 'Tạm dừng' },
];

const recentActivity = [
  { initials: 'TB', color: 'mint', title: 'Tiệm Bánh Sông Hàn đăng 8 túi mới', time: '2 phút trước' },
  { initials: 'QB', color: 'blue', title: 'TNV Quốc Bảo hoàn thành giao 18 suất', time: '5 phút trước' },
  { initials: '!', color: 'orange', title: 'Báo cáo vi phạm mới #RP-1042', time: '12 phút trước' },
  { initials: 'PH', color: 'lavender', title: 'Phi Hùng quyên góp 3 suất ăn', time: '20 phút trước' },
  { initials: 'NS', color: 'yellow', title: 'Hồ sơ đối tác “Nhà Sushi Mỹ Khê” chờ duyệt', time: '35 phút trước' },
];

const fmt = (value: number) => new Intl.NumberFormat('vi-VN').format(value);
const initials = (name: string) => name.split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase();

function App() {
  const [page, setPage] = useState<Page>('login');
  const [users, setUsers] = useState(seedUsers);
  const [stores, setStores] = useState(seedStores);
  const [selectedUser, setSelectedUser] = useState(seedUsers[0]);
  const [role, setRole] = useState<Role>('Tất cả');
  const [userStatusFilter, setUserStatusFilter] = useState('Tất cả');
  const [userQuery, setUserQuery] = useState('');
  const [storeStatus, setStoreStatus] = useState('Tất cả');
  const [storeQuery, setStoreQuery] = useState('');
  const [dateRange, setDateRange] = useState<'30 ngày' | '90 ngày'>('30 ngày');
  const [userPage, setUserPage] = useState(1);
  const [storePage, setStorePage] = useState(1);
  const [userTab, setUserTab] = useState('Đơn hàng');
  const [filterOpen, setFilterOpen] = useState(false);
  const [showAddStore, setShowAddStore] = useState(false);
  const [notice, setNotice] = useState('');
  const [partners, setPartners] = useState(partnerSeed);
  const [selectedPartnerId, setSelectedPartnerId] = useState(partnerSeed[0].id);
  const [campaigns, setCampaigns] = useState(campaignSeed);

  const filteredUsers = useMemo(() => users.filter((user) => (role === 'Tất cả' || user.role === role)
    && (userStatusFilter === 'Tất cả' || user.status === userStatusFilter)
    && `${user.name} ${user.email} ${user.phone}`.toLowerCase().includes(userQuery.toLowerCase())), [users, role, userStatusFilter, userQuery]);
  const filteredStores = useMemo(() => stores.filter((store) => (storeStatus === 'Tất cả' || store.status === storeStatus)
    && `${store.name} ${store.kind} ${store.area}`.toLowerCase().includes(storeQuery.toLowerCase())), [stores, storeStatus, storeQuery]);

  const openUser = (user: UserRow) => { setSelectedUser(user); setUserTab('Đơn hàng'); setPage('user-detail'); };
  const exportUsers = () => {
    const rows = [['Mã', 'Họ tên', 'Email', 'Vai trò', 'Số điện thoại', 'Đơn hàng', 'Ngày tham gia', 'Trạng thái'], ...filteredUsers.map((user) => [user.id, user.name, user.email, user.role, user.phone, String(user.orders), user.joined, user.status])];
    const csv = '\uFEFF' + rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'foodsave-nguoi-dung.csv'; link.click(); URL.revokeObjectURL(url);
  };
  const lockUser = () => {
    const nextStatus = selectedUser.status === 'Đã khóa' ? 'Hoạt động' : 'Đã khóa';
    const updated = { ...selectedUser, status: nextStatus as UserStatus };
    setSelectedUser(updated); setUsers((current) => current.map((user) => user.id === updated.id ? updated : user));
    setNotice(nextStatus === 'Đã khóa' ? 'Đã khóa tài khoản trong dữ liệu phiên.' : 'Đã mở khóa tài khoản trong dữ liệu phiên.');
  };

  if (page === 'login') return <LoginScreen onLogin={() => setPage('overview')} />;

  const title = page === 'overview' ? 'Tổng quan' : page === 'users' ? 'Người dùng' : page === 'user-detail' ? selectedUser.name : page === 'partners' || page === 'partner-detail' ? 'Duyệt đối tác' : page === 'orders' ? 'Đơn hàng' : page === 'campaigns' || page === 'campaign-create' ? 'Chiến dịch quyên góp' : page === 'reports' ? 'Báo cáo vi phạm' : page === 'vouchers' ? 'Quản lý voucher' : page === 'impact' ? 'Tác động môi trường' : page === 'content' ? 'Quản lý nội dung' : page === 'settings' ? 'Cài đặt hệ thống' : 'Cửa hàng đối tác';
  return <div className="app-shell">
    <Sidebar page={page} go={setPage} onLogout={() => setPage('login')} />
    <main className="main-area">
      <Topbar title={title} onSearch={(value) => page === 'stores' ? setStoreQuery(value) : setUserQuery(value)} onNotice={() => setNotice('Bạn đã xem tất cả thông báo mới.')} />
      <div className="page-content">
        {page === 'overview' && <Overview range={dateRange} setRange={setDateRange} openStores={() => setPage('stores')} />}
        {page === 'users' && <UsersPage users={filteredUsers} role={role} setRole={(value) => { setRole(value); setUserPage(1); }} query={userQuery} setQuery={(value) => { setUserQuery(value); setUserPage(1); }} status={userStatusFilter} setStatus={(value) => { setUserStatusFilter(value); setUserPage(1); }} filterOpen={filterOpen} setFilterOpen={setFilterOpen} page={userPage} setPage={setUserPage} onExport={exportUsers} onOpen={openUser} />}
        {page === 'user-detail' && <UserDetail user={selectedUser} tab={userTab} setTab={setUserTab} onBack={() => setPage('users')} onLock={lockUser} onNotice={() => setNotice(`Đã gửi thông báo tới ${selectedUser.name} (mô phỏng).`)} />}
        {page === 'stores' && <StoresPage stores={filteredStores} status={storeStatus} setStatus={(value) => { setStoreStatus(value); setStorePage(1); }} query={storeQuery} setQuery={setStoreQuery} filterOpen={filterOpen} setFilterOpen={setFilterOpen} page={storePage} setPage={setStorePage} onAdd={() => setShowAddStore(true)} />}
        {page === 'partners' && <PartnersPage partners={partners} onOpen={(id) => { setSelectedPartnerId(id); setPage('partner-detail'); }} />}
        {page === 'partner-detail' && <PartnerDetail partner={partners.find((item) => item.id === selectedPartnerId) ?? partners[0]} onBack={() => setPage('partners')} onDecision={(status) => { setPartners((current) => current.map((item) => item.id === selectedPartnerId ? { ...item, status } : item)); setPage('partners'); setNotice(`Đã cập nhật trạng thái hồ sơ ${selectedPartnerId} thành “${status}”.`); }} />}
        {page === 'orders' && <OrdersPage />}
        {page === 'campaigns' && <CampaignsPage campaigns={campaigns} onCreate={() => setPage('campaign-create')} />}
        {page === 'campaign-create' && <CampaignCreate onDraft={(campaign) => { setCampaigns((current) => [campaign, ...current]); setPage('campaigns'); setNotice('Đã lưu bản nháp trong phiên.'); }} onPublish={(campaign) => { setCampaigns((current) => [{ ...campaign, published: true }, ...current]); setPage('campaigns'); setNotice('Chiến dịch đã được thêm vào danh sách trong phiên.'); }} />}
        {page === 'reports' && <ReportsPage />}
        {page === 'vouchers' && <VouchersPage />}
        {page === 'impact' && <ImpactPage />}
        {page === 'content' && <ContentPage />}
        {page === 'settings' && <SettingsPage />}
      </div>
    </main>
    {notice && <div className="toast" role="status"><Check size={16} />{notice}<button aria-label="Đóng thông báo" onClick={() => setNotice('')}><X size={16} /></button></div>}
    {showAddStore && <AddStoreModal onClose={() => setShowAddStore(false)} onAdd={(name, kind) => { setStores((current) => [{ id: `S-${208 + current.length}`, name, kind, area: 'Chưa phân khu', bags: 0, rating: 0, revenue: 0, status: 'Chờ duyệt' }, ...current]); setStorePage(1); setShowAddStore(false); setNotice('Đã thêm cửa hàng vào dữ liệu phiên.'); }} />}
  </div>;
}

function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactor, setTwoFactor] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  return <div className="login-screen">
    <aside className="login-brand">
      <Brand />
      <div className="brand-copy"><p className="eyebrow">NỀN TẢNG QUẢN TRỊ FOODSave</p><h1>Bảng điều khiển cho hệ sinh thái giải cứu đồ ăn</h1><p>Theo dõi người dùng, cửa hàng, đơn hàng và tác động môi trường của FoodSave theo thời gian thực.</p>
        <div className="login-stats"><StatMini value="48,6 tấn" label="đồ ăn đã cứu" /><StatMini value="1.284" label="cửa hàng" /><StatMini value="52.340" label="người dùng" /></div>
      </div>
      <div className="brand-footer"><span>© 2026 FoodSave</span><span>Đà Nẵng, Việt Nam</span></div>
    </aside>
    <section className="login-panel">
      <form className="login-form" onSubmit={(event) => { event.preventDefault(); onLogin(); }}>
        <div className="login-mobile-brand"><Brand /></div>
        <span className="section-label">KHU VỰC NỘI BỘ</span><h2>Đăng nhập quản trị</h2><p>Chỉ dành cho tài khoản nội bộ được cấp quyền.</p>
        <label className="field-label" htmlFor="admin-email">Email công việc</label><div className="input-shell"><Users size={17} /><input id="admin-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ten@foodsave.vn" required /></div>
        <label className="field-label" htmlFor="admin-password">Mật khẩu</label><div className="input-shell"><ShieldCheck size={17} /><input id="admin-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" className="input-action" onClick={() => setShowPassword((value) => !value)}>{showPassword ? 'Ẩn' : 'Hiện'}</button></div>
        {twoFactor && <><label className="field-label" htmlFor="two-factor">Mã xác thực 2 lớp</label><div className="input-shell"><ShieldCheck size={17} /><input id="two-factor" inputMode="numeric" placeholder="Nhập mã 6 số" maxLength={6} minLength={6} pattern="[0-9]{6}" title="Mã xác thực gồm 6 chữ số" required /></div></>}
        <div className="form-options"><label className="check-label"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />Ghi nhớ đăng nhập</label><button type="button" className="text-button" onClick={() => alert('Liên hệ quản trị viên hệ thống để đặt lại mật khẩu.')}>Quên mật khẩu?</button></div>
        <button className="button primary login-submit" type="submit">Đăng nhập <ArrowRight size={17} /></button>
        <button type="button" className="two-factor-row" onClick={() => setTwoFactor((value) => !value)}><span className={`toggle ${twoFactor ? 'on' : ''}`}><span /></span><span><b>Bảo vệ bằng xác thực 2 lớp (2FA)</b><small>{twoFactor ? 'Mã xác thực sẽ được yêu cầu khi đăng nhập.' : 'Bật để tăng cường bảo mật tài khoản.'}</small></span></button>
        <p className="demo-note">Bản xem trước · đăng nhập bằng dữ liệu phiên</p>
      </form>
    </section>
  </div>;
}

function StatMini({ value, label }: { value: string; label: string }) { return <div className="stat-mini"><strong>{value}</strong><span>{label}</span></div>; }
function Brand({ compact = false }: { compact?: boolean }) { return <div className={`brand ${compact ? 'compact' : ''}`}><span className="brand-mark"><Leaf size={19} fill="currentColor" /></span><strong>FoodSave</strong><small>ADMIN</small></div>; }

type NavItem = { label: string; icon: typeof Users; page: Page; badge?: string; dot?: boolean };
const navGroups: { title: string; items: NavItem[] }[] = [
  { title: 'TỔNG QUAN', items: [{ label: 'Tổng quan', icon: Activity, page: 'overview' as Page }] },
  { title: 'QUẢN LÝ', items: [{ label: 'Người dùng', icon: Users, page: 'users' as Page, badge: '52k' }, { label: 'Cửa hàng', icon: Store, page: 'stores' as Page }, { label: 'Duyệt đối tác', icon: ShieldCheck, page: 'partners' as Page, badge: '12' }, { label: 'Đơn hàng', icon: ShoppingBag, page: 'orders' as Page }, { label: 'Chiến dịch', icon: Leaf, page: 'campaigns' as Page }, { label: 'Tình nguyện viên', icon: Leaf, page: 'overview' as Page }] },
  { title: 'HỆ THỐNG', items: [{ label: 'Báo cáo vi phạm', icon: ShieldCheck, page: 'reports' as Page, dot: true }, { label: 'Voucher', icon: ShoppingBag, page: 'vouchers' as Page }, { label: 'Báo cáo & thống kê', icon: ArrowUpRight, page: 'impact' as Page }, { label: 'Quản lý nội dung', icon: Activity, page: 'content' as Page }, { label: 'Cài đặt', icon: SlidersHorizontal, page: 'settings' as Page }] },
];

function Sidebar({ page, go, onLogout }: { page: Page; go: (page: Page) => void; onLogout: () => void }) {
  return <aside className="sidebar"><div className="sidebar-brand"><Brand compact /></div><nav>{navGroups.map((group) => <section className="nav-group" key={group.title}><span className="nav-heading">{group.title}</span>{group.items.map(({ label, icon: Icon, page: target, badge, dot }) => <button key={label} className={`nav-item ${page === target || (page === 'user-detail' && target === 'users') || (page === 'partner-detail' && target === 'partners') || (page === 'campaign-create' && target === 'campaigns') ? 'active' : ''}`} onClick={() => go(target)}><Icon size={17} /><span>{label}</span>{badge && <small>{badge}</small>}{dot && <i />}</button>)}</section>)}</nav><div className="sidebar-bottom"><button className="nav-item" onClick={() => alert('Trung tâm trợ giúp FoodSave')}><CircleHelp size={17} /><span>Trợ giúp</span></button><button className="account-card" onClick={onLogout}><span className="account-avatar">HL</span><span className="account-copy"><b>Hoàng Linh</b><small>Quản trị viên</small></span><LogOut size={15} /></button></div></aside>;
}

function Topbar({ title, onSearch, onNotice }: { title: string; onSearch: (value: string) => void; onNotice: () => void }) {
  return <header className="topbar"><div className="topbar-mobile"><button aria-label="Mở menu" className="icon-button"><Menu size={20} /></button><Brand compact /></div><div className="breadcrumbs"><span>FoodSave</span><ChevronRight size={13} /><b>{title}</b></div><div className="topbar-actions"><label className="search-box"><Search size={16} /><input placeholder="Tìm người dùng, cửa hàng, mã..." onChange={(event) => onSearch(event.target.value)} /><kbd>⌘ K</kbd></label><button className="icon-button notification-button" aria-label="Thông báo" onClick={onNotice}><Bell size={18} /><i /></button><span className="topbar-avatar">HL</span></div></header>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) { return <div className="page-heading"><div>{eyebrow && <span className="section-label">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>; }
function KpiCard({ label, value, delta, icon: Icon, tone, detail }: { label: string; value: string; delta: string; icon: typeof Users; tone: string; detail: string }) { return <article className="kpi-card"><div className="kpi-top"><span>{label}</span><span className={`kpi-icon ${tone}`}><Icon size={17} /></span></div><div className="kpi-value">{value}</div><div className="kpi-foot"><span className="delta"><ArrowUpRight size={13} />{delta}</span><span>{detail}</span></div></article>; }

function Overview({ range, setRange, openStores }: { range: '30 ngày' | '90 ngày'; setRange: (range: '30 ngày' | '90 ngày') => void; openStores: () => void }) {
  const pointsA = range === '30 ngày' ? '0,155 42,136 82,150 123,112 164,123 205,105 246,117 287,81 328,93 369,75 410,92 451,64 492,78 533,50 574,68 615,36 656,46 674,30' : '0,166 42,148 82,151 123,131 164,140 205,112 246,121 287,96 328,110 369,83 410,96 451,72 492,83 533,60 574,72 615,42 656,52 674,28';
  const pointsB = range === '30 ngày' ? '0,171 42,163 82,168 123,145 164,155 205,131 246,143 287,120 328,135 369,110 410,121 451,101 492,116 533,92 574,106 615,84 656,94 674,74' : '0,176 42,170 82,172 123,157 164,163 205,149 246,154 287,136 328,144 369,126 410,138 451,119 492,128 533,110 574,120 615,98 656,108 674,90';
  return <>
    <PageHeading eyebrow="THỨ TƯ, 23 THÁNG 12, 2026" title="Tổng quan" description="Chào buổi sáng, Hoàng Linh. Đây là tình hình FoodSave hôm nay." action={<button className="button secondary" onClick={() => window.print()}><Download size={16} />Tải báo cáo</button>} />
    <div className="kpi-grid"><KpiCard label="Người dùng" value="52.340" delta="12,8%" detail="so với tháng trước" icon={Users} tone="green" /><KpiCard label="Cửa hàng đối tác" value="1.284" delta="8,2%" detail="so với tháng trước" icon={Store} tone="blue" /><KpiCard label="Túi đã bán" value="8.912" delta="18,6%" detail="so với tháng trước" icon={ShoppingBag} tone="orange" /><KpiCard label="Đồ ăn đã cứu" value="48,6 tấn" delta="15,3%" detail="so với tháng trước" icon={Leaf} tone="lime" /></div>
    <div className="overview-row"><section className="panel chart-panel"><div className="panel-heading"><div><h2>Túi bán & doanh thu</h2><p>Hiệu suất nền tảng trong {range.toLowerCase()} gần nhất</p></div><div className="segmented"><button className={range === '30 ngày' ? 'selected' : ''} onClick={() => setRange('30 ngày')}>30 ngày</button><button className={range === '90 ngày' ? 'selected' : ''} onClick={() => setRange('90 ngày')}>90 ngày</button></div></div><div className="chart-legend"><span><i className="legend-green" />Túi bán</span><span><i className="legend-orange" />Doanh thu (triệu đ)</span></div><div className="line-chart"><div className="chart-y-labels"><span>500</span><span>400</span><span>300</span><span>200</span><span>100</span></div><svg viewBox="0 0 674 210" preserveAspectRatio="none" role="img" aria-label={`Biểu đồ túi bán và doanh thu ${range}`}><defs><linearGradient id="green-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1f9d55" stopOpacity=".12" /><stop offset="1" stopColor="#1f9d55" stopOpacity="0" /></linearGradient></defs>{[40,90,140,190].map((y) => <line key={y} x1="0" x2="674" y1={y} y2={y} className="gridline" />)}<polygon points={`0,210 ${pointsA} 674,210`} fill="url(#green-area)" /><polyline points={pointsA} className="line-a" /><polyline points={pointsB} className="line-b" />{pointsA.split(' ').filter((_, index) => index % 3 === 0).map((point) => { const [cx, cy] = point.split(','); return <circle key={point} cx={cx} cy={cy} r="3" className="point-a" />; })}</svg><div className="chart-x-labels"><span>24/11</span><span>30/11</span><span>06/12</span><span>12/12</span><span>18/12</span><span>23/12</span></div></div></section><ActivityPanel /></div>
    <div className="overview-row bottom-row"><section className="panel pending-panel"><div className="panel-heading"><div><h2>Đối tác chờ duyệt <span className="count-tag">12</span></h2><p>Hồ sơ cần xem xét</p></div><button className="link-button" onClick={openStores}>Xem tất cả <ArrowRight size={15} /></button></div><div className="simple-table-wrap"><table className="simple-table"><thead><tr><th>Cửa hàng</th><th>Loại hình</th><th>Ngày gửi</th><th>Trạng thái</th></tr></thead><tbody>{[{ initials: 'NS', name: 'Nhà Sushi Mỹ Khê', area: 'Thanh Khê', kind: 'Nhà hàng', date: '11/11/2026', status: 'Chờ duyệt' }, { initials: 'GM', name: 'GreenMart Ngũ Hành Sơn', area: 'Hòa Vang', kind: 'Siêu thị', date: '10/11/2026', status: 'Chờ duyệt' }, { initials: 'BC', name: 'Bếp Chay An Lạc', area: 'Liên Chiểu', kind: 'Quán chay', date: '10/11/2026', status: 'Thiếu hồ sơ' }].map((store) => <tr key={store.name}><td><span className="table-person"><Avatar name={store.initials} tone="mint" /><span><b>{store.name}</b><small>{store.area}</small></span></span></td><td>{store.kind}</td><td>{store.date}</td><td><StatusBadge status={store.status} /></td></tr>)}</tbody></table></div></section><DistrictsPanel /></div>
  </>;
}

function ActivityPanel() { return <section className="panel activity-panel"><div className="panel-heading"><div><h2>Hoạt động gần đây</h2><p>Sự kiện mới nhất trên nền tảng</p></div><button className="icon-button small" aria-label="Tuỳ chọn"><Ellipsis size={19} /></button></div><div className="activity-list">{recentActivity.map((activity) => <div className="activity-item" key={activity.title}><Avatar name={activity.initials} tone={activity.color} /><div><p>{activity.title}</p><small>{activity.time}</small></div><span className="activity-dot" /></div>)}</div><button className="panel-footer-link">Xem toàn bộ hoạt động <ArrowRight size={14} /></button></section>; }
function DistrictsPanel() { return <section className="panel districts-panel"><div className="panel-heading"><div><h2>Quận/huyện cứu nhiều đồ ăn nhất</h2><p>Theo khối lượng tích luỹ</p></div><button className="icon-button small" aria-label="Tuỳ chọn"><Ellipsis size={19} /></button></div><div className="district-list">{[{ name: 'Hải Châu', amount: '9,8 tấn', percent: 100 }, { name: 'Thanh Khê', amount: '7,2 tấn', percent: 74 }, { name: 'Cẩm Lệ', amount: '5,4 tấn', percent: 55 }, { name: 'Sơn Trà', amount: '4,8 tấn', percent: 49 }].map((district) => <div className="district-item" key={district.name}><div><b>{district.name}</b><span>{district.amount}</span></div><div className="progress-track"><i style={{ width: `${district.percent}%` }} /></div></div>)}</div></section>; }

function UsersPage({ users, role, setRole, query, setQuery, status, setStatus, filterOpen, setFilterOpen, page, setPage, onExport, onOpen }: { users: UserRow[]; role: Role; setRole: (role: Role) => void; query: string; setQuery: (query: string) => void; status: string; setStatus: (status: string) => void; filterOpen: boolean; setFilterOpen: (open: boolean) => void; page: number; setPage: (page: number) => void; onExport: () => void; onOpen: (user: UserRow) => void }) {
  const roles: { label: Role; count: string }[] = [{ label: 'Tất cả', count: '52.340' }, { label: 'Người mua', count: '48.920' }, { label: 'Cửa hàng', count: '1.284' }, { label: 'Tình nguyện viên', count: '2.136' }];
  return <>
    <PageHeading eyebrow="CỘNG ĐỒNG FOODSave" title="Quản lý người dùng" description="Quản lý tài khoản, vai trò và trạng thái thành viên trên nền tảng." action={<button className="button secondary" onClick={onExport}><Download size={16} />Xuất CSV</button>} />
    <div className="role-tabs">{roles.map((item) => <button key={item.label} className={role === item.label ? 'active' : ''} onClick={() => setRole(item.label)}>{item.label}<span>{item.count}</span></button>)}</div>
    <section className="panel data-panel"><div className="table-toolbar"><div className="toolbar-title"><h2>Danh sách người dùng</h2><span className="count-tag">{users.length} hiển thị</span></div><div className="toolbar-actions"><label className="table-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên, email, SĐT..." /></label><div className="filter-wrap"><button className={`button filter-button ${filterOpen || status !== 'Tất cả' ? 'active' : ''}`} onClick={() => setFilterOpen(!filterOpen)}><Filter size={15} />{status === 'Tất cả' ? 'Bộ lọc' : status}<ChevronDown size={14} /></button>{filterOpen && <div className="filter-menu"><b>Lọc trạng thái</b>{['Tất cả', 'Hoạt động', 'Chờ xác minh', 'Đã khóa'].map((item) => <button key={item} onClick={() => { setStatus(item); setFilterOpen(false); }}>{item}</button>)}</div>}</div></div></div>
      <div className="table-scroll"><table className="data-table users-table"><thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" /></th><th>Người dùng</th><th>Vai trò</th><th>Số điện thoại</th><th>Đơn hàng</th><th>Ngày tham gia</th><th>Trạng thái</th><th /></tr></thead><tbody>{users.slice((page - 1) * 6, page * 6).map((user, index) => <tr key={user.id}><td><input type="checkbox" aria-label={`Chọn ${user.name}`} /></td><td><button className="table-person user-cell" onClick={() => onOpen(user)}><Avatar name={initials(user.name)} tone={['mint', 'blue', 'orange', 'lavender'][index % 4]} /><span><b>{user.name}</b><small>{user.email}</small></span></button></td><td><RoleBadge role={user.role} /></td><td>{user.phone}</td><td>{user.orders}</td><td>{user.joined}</td><td><StatusBadge status={user.status} /></td><td><button className="icon-button tiny" aria-label={`Thêm tuỳ chọn cho ${user.name}`} onClick={() => onOpen(user)}><Ellipsis size={17} /></button></td></tr>)}</tbody></table></div>
      <Pagination count={users.length} page={page} setPage={setPage} label="người dùng" />
    </section><p className="mock-note"><i />Dữ liệu mẫu trong phiên · thay đổi không gửi lên hệ thống.</p>
  </>;
}

function UserDetail({ user, tab, setTab, onBack, onLock, onNotice }: { user: UserRow; tab: string; setTab: (tab: string) => void; onBack: () => void; onLock: () => void; onNotice: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const tabs = ['Đơn hàng', 'Quyên góp', 'Báo cáo', 'Nhật ký'];
  const orders = [{ id: '#FS2041', item: 'Túi bất ngờ bánh ngọt', store: 'Tiệm Bánh Sông Hàn', date: '22/12/2026', amount: '45.000đ', status: 'Hoàn thành' }, { id: '#FS1982', item: 'Túi rau củ tươi', store: 'Rau Sạch Túy Loan', date: '20/12/2026', amount: '32.000đ', status: 'Hoàn thành' }, { id: '#FS1920', item: 'Cơm nhà cuối ngày', store: 'Cơm Niêu Nhà Xanh', date: '18/12/2026', amount: '28.000đ', status: 'Đã nhận' }];
  return <><div className="backline"><button className="back-button" onClick={onBack}><ChevronLeft size={16} />Người dùng</button><span>/</span><small>{user.id}</small></div><div className="detail-layout"><div className="detail-left"><section className="panel profile-panel"><div className="profile-menu"><button className="icon-button small" aria-label="Tuỳ chọn" onClick={() => setMenuOpen(!menuOpen)}><Ellipsis size={19} /></button>{menuOpen && <div className="filter-menu detail-menu"><button onClick={() => { setMenuOpen(false); onNotice(); }}>Gửi thông báo</button><button onClick={() => { setMenuOpen(false); onLock(); }}>{user.status === 'Đã khóa' ? 'Mở khoá tài khoản' : 'Khóa tài khoản'}</button></div>}</div><Avatar name={initials(user.name)} tone="mint" size="large" /><h2>{user.name}</h2><p>{user.email}</p><div className="profile-badges"><RoleBadge role={user.role} /><StatusBadge status={user.status} /></div><div className="profile-meta"><div><span>Mã người dùng</span><b>{user.id}</b></div><div><span>Khu vực</span><b>{user.area}, Đà Nẵng</b></div><div><span>Ngày tham gia</span><b>{user.joined}</b></div><div><span>Số điện thoại</span><b>{user.phone}</b></div></div><div className="profile-actions"><button className="button secondary" onClick={onNotice}><Bell size={15} />Gửi thông báo</button><button className="button danger" onClick={onLock}><ShieldCheck size={15} />{user.status === 'Đã khóa' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}</button></div></section><section className="panel log-panel"><div className="panel-heading"><div><h2>Nhật ký gần đây</h2><p>Hoạt động tài khoản</p></div><button className="link-button">Xem tất cả <ArrowRight size={15} /></button></div><div className="log-list">{[{ text: 'Hoàn thành đơn hàng #FS2041', time: 'Hôm nay, 14:32' }, { text: 'Cập nhật số điện thoại liên hệ', time: '20/12/2026, 09:14' }, { text: 'Đăng nhập từ thiết bị mới', time: '18/12/2026, 18:05' }].map((log) => <div className="log-item" key={log.text}><span><Check size={13} /></span><div><b>{log.text}</b><small>{log.time}</small></div></div>)}</div></section></div><div className="detail-right"><div className="detail-stats"><KpiCard label="Tổng đơn hàng" value={String(user.orders)} delta="8,4%" detail="tháng này" icon={ShoppingBag} tone="green" /><KpiCard label="Tổng chi tiêu" value="2.450.000đ" delta="6,2%" detail="tháng này" icon={ArrowUpRight} tone="blue" /><KpiCard label="Ngày hoạt động" value="186 ngày" delta="12 ngày" detail="tháng này" icon={Clock3} tone="orange" /></div><section className="panel detail-activity"><div className="panel-heading"><div><h2>Lịch sử hoạt động</h2><p>Thông tin tương tác của thành viên</p></div><button className="icon-button small" aria-label="Tuỳ chọn"><Ellipsis size={19} /></button></div><div className="detail-tabs">{tabs.map((item) => <button className={tab === item ? 'active' : ''} key={item} onClick={() => setTab(item)}>{item}{item === 'Báo cáo' && <span className="tab-count">2</span>}</button>)}</div>{tab === 'Đơn hàng' ? <div className="table-scroll"><table className="data-table compact-table"><thead><tr><th>Mã đơn</th><th>Sản phẩm / cửa hàng</th><th>Ngày</th><th>Giá trị</th><th>Trạng thái</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><b>{order.id}</b></td><td><span className="stacked"><b>{order.item}</b><small>{order.store}</small></span></td><td>{order.date}</td><td>{order.amount}</td><td><StatusBadge status={order.status} /></td></tr>)}</tbody></table></div> : <div className="tab-empty"><span className="kpi-icon green"><Activity size={17} /></span><b>{tab === 'Quyên góp' ? '12 lượt quyên góp' : tab === 'Báo cáo' ? '2 báo cáo đã gửi' : 'Nhật ký hoạt động'}</b><p>Thông tin {tab.toLowerCase()} mẫu được lưu trong phiên này.</p></div>}</section></div></div></>;
}

function StoresPage({ stores, status, setStatus, query, setQuery, filterOpen, setFilterOpen, page, setPage, onAdd }: { stores: StoreRow[]; status: string; setStatus: (status: string) => void; query: string; setQuery: (query: string) => void; filterOpen: boolean; setFilterOpen: (open: boolean) => void; page: number; setPage: (page: number) => void; onAdd: () => void }) {
  const filters = [{ name: 'Tất cả', count: '1.284' }, { name: 'Hoạt động', count: '1.246' }, { name: 'Chờ duyệt', count: '12' }, { name: 'Tạm dừng', count: '26' }];
  return <><PageHeading eyebrow="ĐỐI TÁC FOODSave" title="Cửa hàng đối tác" description="Theo dõi hồ sơ, hiệu suất và trạng thái hoạt động của cửa hàng." action={<button className="button primary" onClick={onAdd}><span className="plus-mark">+</span>Thêm cửa hàng</button>} /><div className="role-tabs store-tabs">{filters.map((filter) => <button key={filter.name} className={status === filter.name ? 'active' : ''} onClick={() => setStatus(filter.name)}>{filter.name}<span>{filter.count}</span></button>)}</div><section className="panel data-panel"><div className="table-toolbar"><div className="toolbar-title"><h2>Danh sách cửa hàng</h2><span className="count-tag">{stores.length} hiển thị</span></div><div className="toolbar-actions"><label className="table-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm cửa hàng, khu vực..." /></label><div className="filter-wrap"><button className={`button filter-button ${filterOpen ? 'active' : ''}`} onClick={() => setFilterOpen(!filterOpen)}><Filter size={15} />Bộ lọc<ChevronDown size={14} /></button>{filterOpen && <div className="filter-menu">{['Tất cả', 'Hoạt động', 'Chờ duyệt', 'Tạm dừng'].map((item) => <button key={item} onClick={() => { setStatus(item); setFilterOpen(false); }}>{item}</button>)}</div>}</div></div></div><div className="table-scroll"><table className="data-table stores-table"><thead><tr><th><input type="checkbox" aria-label="Chọn tất cả cửa hàng" /></th><th>Cửa hàng</th><th>Loại hình</th><th>Khu vực</th><th>Túi đã bán</th><th>Đánh giá</th><th>Doanh thu TTM</th><th>Trạng thái</th><th /></tr></thead><tbody>{stores.slice((page - 1) * 6, page * 6).map((store, index) => <tr key={store.id}><td><input type="checkbox" aria-label={`Chọn ${store.name}`} /></td><td><span className="table-person"><Avatar name={initials(store.name)} tone={['mint', 'blue', 'orange', 'lavender'][index % 4]} /><span><b>{store.name}</b><small>{store.id}</small></span></span></td><td>{store.kind}</td><td>{store.area}</td><td>{fmt(store.bags)}</td><td><span className="rating">★</span> {store.rating.toFixed(1)}</td><td>{fmt(store.revenue)}đ</td><td><StatusBadge status={store.status} /></td><td><button className="icon-button tiny" aria-label={`Tuỳ chọn ${store.name}`}><Ellipsis size={17} /></button></td></tr>)}</tbody></table></div><Pagination count={stores.length} page={page} setPage={setPage} label="cửa hàng" /></section><p className="mock-note"><i />Dữ liệu cửa hàng mẫu trong phiên · trạng thái chưa kết nối API quản trị.</p></>;
}

function Avatar({ name, tone, size }: { name: string; tone: string; size?: 'large' }) { return <span className={`avatar ${tone} ${size === 'large' ? 'avatar-large' : ''}`}>{name}</span>; }
function RoleBadge({ role }: { role: string }) { const className = role === 'Cửa hàng' ? 'store' : role === 'Tình nguyện viên' ? 'volunteer' : 'buyer'; return <span className={`role-badge ${className}`}>{role}</span>; }
function StatusBadge({ status }: { status: string }) { const style = ['Hoạt động', 'Đã nhận', 'Hoàn thành'].includes(status) ? 'success' : status === 'Chờ duyệt' || status === 'Chờ xác minh' || status === 'Thiếu hồ sơ' ? 'pending' : 'danger'; return <span className={`status-badge ${style}`}><i />{status}</span>; }
function Pagination({ count, page, setPage, label }: { count: number; page: number; setPage: (page: number) => void; label: string }) { const pageCount = Math.max(1, Math.ceil(count / 6)); return <div className="pagination"><span>Hiển thị {count ? (page - 1) * 6 + 1 : 0}–{Math.min(count, page * 6)} trên {count} {label}</span><div><button aria-label="Trang trước" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={15} /></button>{Array.from({ length: Math.min(3, pageCount) }).map((_, index) => <button key={index} className={page === index + 1 ? 'current' : ''} onClick={() => setPage(index + 1)}>{index + 1}</button>)}{pageCount > 3 && <span className="pagination-ellipsis">…</span>}{pageCount > 3 && <button onClick={() => setPage(pageCount)}>{pageCount}</button>}<button aria-label="Trang sau" disabled={page >= pageCount} onClick={() => setPage(page + 1)}><ChevronRight size={15} /></button></div></div>; }

function AddStoreModal({ onClose, onAdd }: { onClose: () => void; onAdd: (name: string, kind: string) => void }) { const [name, setName] = useState(''); const [kind, setKind] = useState('Nhà hàng'); return <div className="modal-backdrop" onClick={onClose}><form className="modal-card" onClick={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); onAdd(name.trim(), kind); }}><button type="button" className="modal-close" aria-label="Đóng" onClick={onClose}><X size={18} /></button><span className="section-label">QUẢN LÝ ĐỐI TÁC</span><h2>Thêm cửa hàng</h2><p>Thông tin được thêm vào dữ liệu xem trước hiện tại.</p><label className="field-label" htmlFor="store-name">Tên cửa hàng</label><input id="store-name" className="modal-input" value={name} onChange={(event) => setName(event.target.value)} required placeholder="Ví dụ: Tiệm Bánh Sông Hàn" /><label className="field-label" htmlFor="store-kind">Loại hình</label><select id="store-kind" className="modal-input" value={kind} onChange={(event) => setKind(event.target.value)}><option>Nhà hàng</option><option>Tiệm bánh</option><option>Siêu thị</option><option>Quán ăn</option></select><div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Huỷ</button><button type="submit" className="button primary" disabled={!name.trim()}>Thêm cửa hàng</button></div></form></div>; }

createRoot(document.getElementById('root')!).render(<App />);
