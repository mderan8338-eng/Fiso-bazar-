import { Component, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Home, Search, Plus, MessageCircle, User, LogOut, Pencil, Trash2, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signOut,
} from 'firebase/auth';
import {
  collection, doc, onSnapshot, addDoc, updateDoc, deleteDoc, setDoc, getDocs,
  serverTimestamp, query, where, orderBy,
} from 'firebase/firestore';
import { auth, db, firebaseConfigured, OWNER_EMAIL } from './firebase.js';
import LiquidNavbar from './LiquidNavbar.jsx';

const WA_RE = /^\+?\d{10,15}$/;
const isValidWhatsapp = v => WA_RE.test(v || '');

const NAV = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'search', label: 'Search', icon: Search },
  { key: 'add', label: 'Add', icon: Plus, adminOnly: true },
  { key: 'messages', label: 'Messages', icon: MessageCircle },
  { key: 'profile', label: 'Profile', icon: User },
];

class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div className="center">
          <div className="glass pad" style={{ maxWidth: 420 }}>
            <h2>Something went wrong</h2>
            <p className="muted" style={{ marginTop: 8 }}>{String(this.state.error.message || this.state.error)}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      {firebaseConfigured ? <Main /> : <SetupNeeded />}
    </ErrorBoundary>
  );
}

function SetupNeeded() {
  return (
    <div className="center">
      <div className="glass pad" style={{ maxWidth: 420 }}>
        <h2>Setup needed</h2>
        <p className="muted" style={{ marginTop: 8 }}>
          Add the six VITE_FIREBASE_ environment variables (see .env.example and README.md), then restart the app.
        </p>
      </div>
    </div>
  );
}

function Main() {
  const [user, setUser] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  if (user === undefined) return <div className="center muted">Loading…</div>;
  if (!user) return <AuthScreen />;
  return <Shell user={user} />;
}

function friendly(err) {
  const c = err.code || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found'))
    return 'Email or password is incorrect.';
  if (c.includes('email-already-in-use')) return 'An account with this email already exists.';
  if (c.includes('weak-password')) return 'Password must be at least 6 characters.';
  if (c.includes('invalid-email')) return 'Please enter a valid email address.';
  if (c.includes('too-many-requests')) return 'Too many attempts. Try again later.';
  return err.message || 'Something went wrong.';
}

function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isLogin = mode === 'login';

  const submit = async e => {
    e.preventDefault();
    setError(''); setNotice(''); setBusy(true);
    const mail = email.trim().toLowerCase();
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, mail, password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, mail, password);
        await setDoc(doc(db, 'users', cred.user.uid), {
          email: mail, role: 'customer', city: '', area: '', whatsapp: '', updatedAt: serverTimestamp(),
        }, { merge: true });
        await sendEmailVerification(cred.user);
        setNotice('Account created. Check your inbox to verify your email.');
      }
    } catch (err) {
      setError(friendly(err));
    }
    setBusy(false);
  };

  const resetPassword = async () => {
    setError(''); setNotice('');
    const mail = email.trim().toLowerCase();
    if (!mail) { setError('Enter your email first.'); return; }
    try {
      await sendPasswordResetEmail(auth, mail);
      setNotice('Password reset email sent.');
    } catch (err) {
      setError(friendly(err));
    }
  };

  return (
    <div className="login-wrap">
      <motion.form className="login-card" onSubmit={submit}
        initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <span className="corner tl" aria-hidden="true" />
        <span className="corner br" aria-hidden="true" />

        <h1>{isLogin ? 'Welcome Back' : 'Create Account'}</h1>
        <p className="sub">Enter your credentials to access your secure account</p>

        <label htmlFor="em">Email Address</label>
        <div className="field">
          <Mail size={16} />
          <input id="em" type="email" required autoComplete="email" value={email}
            onChange={e => setEmail(e.target.value)} placeholder="name@domain.com" />
        </div>

        <label htmlFor="pw">Password</label>
        <div className="field">
          <Lock size={16} />
          <input id="pw" type={showPw ? 'text' : 'password'} required minLength={6}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
          <button type="button" className="eye" onClick={() => setShowPw(!showPw)} aria-label="Show or hide password">
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        {isLogin && (
          <div className="row-end">
            <button type="button" className="link" onClick={resetPassword}>Forgot password?</button>
          </div>
        )}

        {error && <p className="err" style={{ marginTop: 14 }}>{error}</p>}
        {notice && <p className="ok" style={{ marginTop: 14 }}>{notice}</p>}

        <button className="btn-login" disabled={busy}>
          {busy ? 'Please wait…' : isLogin ? 'Sign In →' : 'Sign Up →'}
        </button>

        <p className="toggle">
          {isLogin ? "Don't have an account?" : 'Already have an account?'}
          <button type="button" onClick={() => { setMode(isLogin ? 'signup' : 'login'); setError(''); setNotice(''); }}>
            {isLogin ? 'Sign Up' : 'Sign In'}
          </button>
        </p>
      </motion.form>
    </div>
  );
}

function Shell({ user }) {
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');
  const [products, setProducts] = useState(null);
  const [prodError, setProdError] = useState('');
  const [tab, setTab] = useState('home');
  const [q, setQ] = useState('');

  const isOwner = user.email?.toLowerCase() === OWNER_EMAIL && user.emailVerified;
  const role = isOwner ? 'owner' : profile?.role === 'admin' ? 'admin' : 'customer';
  const canManage = role === 'owner' || role === 'admin';
  const complete = !!(profile?.city && profile?.area && isValidWhatsapp(profile?.whatsapp));
  const page = !complete ? 'profile' : tab;
  const items = NAV.filter(n => !n.adminOnly || canManage);

  useEffect(() => onSnapshot(
    doc(db, 'users', user.uid),
    s => { setProfile(s.data() || {}); setProfileError(''); },
    e => setProfileError('Could not load your profile: ' + e.message)
  ), [user.uid]);

  useEffect(() => onSnapshot(
    query(collection(db, 'products'), orderBy('createdAt', 'desc')),
    s => { setProducts(s.docs.map(d => ({ id: d.id, ...d.data() }))); setProdError(''); },
    e => setProdError('Could not load products: ' + e.message)
  ), []);

  const filtered = products?.filter(p =>
    [p.name, p.category].join(' ').toLowerCase().includes(q.trim().toLowerCase()));

  let content;
  if (profileError) content = <p className="err">{profileError}</p>;
  else if (profile === null) content = <p className="muted">Loading…</p>;
  else if (page === 'home') content = (<>
      <h3 className="section-title">New Arrivals</h3>
      <Grid products={products} error={prodError} />
    </>);
  else if (page === 'search') content = (<>
      <h3 className="section-title">Search</h3>
      <input placeholder="Search products or categories" value={q} onChange={e => setQ(e.target.value)} />
      <div style={{ marginTop: 14 }}><Grid products={filtered} error={prodError} /></div>
    </>);
  else if (page === 'add') content = <AddPage products={products} error={prodError} canManage={canManage} />;
  else if (page === 'messages') content = (<>
      <h3 className="section-title">Messages</h3>
      <p className="glass pad muted">No messages yet.</p>
    </>);
  else content = <ProfilePage user={user} profile={profile} role={role} complete={complete} />;

  return (
    <div className="app">
      <header className="glass header">
        <div className="logo">F</div>
        <div>
          <h2>Fiso Bazar BD</h2>
          <div className="brand-sub">Owner by ERAN</div>
          <div className="muted">{role === 'owner' ? 'Owner' : role === 'admin' ? 'Admin' : 'Welcome'}</div>
        </div>
      </header>

      {!user.emailVerified && <p className="err" style={{ marginBottom: 14 }}>Please verify your email address. Check your inbox.</p>}
      {profile && !complete && <p className="ok" style={{ marginBottom: 14 }}>Complete your profile to continue.</p>}

      {content}

      <LiquidNavbar items={items} active={page} onChange={setTab} />
    </div>
  );
}

function Grid({ products, error }) {
  if (error) return <p className="err">{error}</p>;
  if (products === null) return <p className="muted">Loading products…</p>;
  if (!products.length) return <p className="muted">No products yet.</p>;
  return (
    <div className="grid">
      {products.map(p => <ProductCard key={p.id} p={p} />)}
    </div>
  );
}

function ProductCard({ p }) {
  return (
    <motion.div className="glass card" whileHover={{ y: -5 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
      <div className="img">
        {p.image
          ? <img src={p.image} alt={p.name} loading="lazy" onError={e => { e.currentTarget.style.display = 'none'; }} />
          : <span className="muted">No image</span>}
      </div>
      <div className="cat">{p.category}</div>
      <div className="name">{p.name}</div>
      <div className="pricerow"><span className="pill">৳ {Number(p.price).toLocaleString()}</span></div>
    </motion.div>
  );
}

function AddPage({ products, error, canManage }) {
  const [editing, setEditing] = useState(null);
  const [actErr, setActErr] = useState('');

  if (!canManage) return <p className="glass pad muted">Only admins can add products.</p>;

  const remove = async p => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    setActErr('');
    try { await deleteDoc(doc(db, 'products', p.id)); }
    catch (e) { setActErr('Delete failed: ' + e.message); }
  };

  return (
    <>
      <h3 className="section-title">{editing ? 'Edit Product' : 'Add Product'}</h3>
      <div className="glass pad">
        <ProductForm key={editing?.id || 'new'} editing={editing}
          onDone={() => setEditing(null)} onCancel={() => setEditing(null)} />
      </div>

      <h3 className="section-title" style={{ marginTop: 24 }}>Manage Products</h3>
      {(error || actErr) && <p className="err" style={{ marginBottom: 10 }}>{actErr || error}</p>}
      {products === null && <p className="muted">Loading products…</p>}
      {products?.map(p => (
        <div key={p.id} className="glass row">
          <span className="name">{p.name}</span>
          <span className="pill">৳ {Number(p.price).toLocaleString()}</span>
          <button className="btn ghost small" onClick={() => setEditing(p)} aria-label="Edit"><Pencil size={14} /></button>
          <button className="btn danger small" onClick={() => remove(p)} aria-label="Delete"><Trash2 size={14} /></button>
        </div>
      ))}
    </>
  );
}

function ProductForm({ editing, onDone, onCancel }) {
  const empty = { name: '', price: '', category: '', image: '', description: '' };
  const [f, setF] = useState(editing ? { ...editing, price: String(editing.price) } : empty);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });

  const save = async e => {
    e.preventDefault();
    setErr(''); setMsg('');
    const price = Number(f.price);
    if (!f.name.trim() || !f.category.trim() || !(price >= 0)) {
      setErr('Name, category and a valid price are required.');
      return;
    }
    if (f.image && !/^https?:\/\//.test(f.image.trim())) {
      setErr('Image must be a full http or https URL.');
      return;
    }
    setBusy(true);
    const data = {
      name: f.name.trim(), price, category: f.category.trim(),
      image: f.image.trim(), description: f.description.trim(), updatedAt: serverTimestamp(),
    };
    try {
      if (editing) {
        await updateDoc(doc(db, 'products', editing.id), data);
        setMsg('Product updated.');
        onDone?.();
      } else {
        await addDoc(collection(db, 'products'), { ...data, createdAt: serverTimestamp() });
        setMsg('Product added.');
        setF(empty);
      }
    } catch (ex) {
      setErr(ex.message);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={save}>
      <label>Product name</label>
      <input value={f.name} onChange={set('name')} required />
      <label>Price (৳)</label>
      <input type="number" inputMode="decimal" min="0" step="any" value={f.price} onChange={set('price')} required />
      <label>Category</label>
      <input value={f.category} onChange={set('category')} required />
      <label>Image URL</label>
      <input value={f.image} onChange={set('image')} placeholder="https://…" />
      <label>Description</label>
      <textarea rows={3} value={f.description} onChange={set('description')} />

      {err && <p className="err" style={{ marginTop: 14 }}>{err}</p>}
      {msg && <p className="ok" style={{ marginTop: 14 }}>{msg}</p>}

      <div className="stack">
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : editing ? 'Update Product' : 'Save Product'}</button>
        {editing && <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

function ProfilePage({ user, profile, role, complete }) {
  const [f, setF] = useState({ city: '', area: '', whatsapp: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setF({ city: profile.city || '', area: profile.area || '', whatsapp: profile.whatsapp || '' });
  }, [profile.city, profile.area, profile.whatsapp]);

  const save = async e => {
    e.preventDefault();
    setErr(''); setMsg('');
    const city = f.city.trim();
    const area = f.area.trim();
    const wa = f.whatsapp.replace(/[\s-]/g, '');
    if (!city || !area) { setErr('City and Thana or District are required.'); return; }
    if (!isValidWhatsapp(wa)) { setErr('WhatsApp: optional + then 10 to 15 digits.'); return; }
    setBusy(true);
    try {
      await setDoc(doc(db, 'users', user.uid), {
        city, area, whatsapp: wa,
        email: user.email.toLowerCase(),
        role: profile.role || 'customer',
        updatedAt: serverTimestamp(),
      }, { merge: true });
      setMsg('Profile saved.');
    } catch (ex) {
      setErr(ex.message);
    }
    setBusy(false);
  };

  return (
    <>
      <h3 className="section-title">Profile</h3>
      <div className="glass pad">
        <p className="muted">{user.email}</p>
        {!complete && <p className="muted" style={{ marginTop: 8 }}>Please fill in these details before using the app.</p>}
        <form onSubmit={save}>
          <label>City</label>
          <input value={f.city} onChange={e => setF({ ...f, city: e.target.value })} required />
          <label>Thana or District</label>
          <input value={f.area} onChange={e => setF({ ...f, area: e.target.value })} required />
          <label>WhatsApp number</label>
          <input type="tel" inputMode="tel" value={f.whatsapp} placeholder="+8801XXXXXXXXX"
            onChange={e => setF({ ...f, whatsapp: e.target.value })} required />
          {err && <p className="err" style={{ marginTop: 14 }}>{err}</p>}
          {msg && <p className="ok" style={{ marginTop: 14 }}>{msg}</p>}
          <div className="stack"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save Profile'}</button></div>
        </form>
      </div>

      {role === 'owner' && <OwnerTools />}

      {complete && (
        <div className="glass pad" style={{ marginTop: 16 }}>
          <p className="muted">WhatsApp</p>
          <p style={{ fontWeight: 600, fontSize: 18 }}>{profile.whatsapp}</p>
          <p className="muted" style={{ marginTop: 6 }}>{profile.city}, {profile.area}</p>
        </div>
      )}

      <div className="stack">
        <button className="btn ghost" onClick={() => signOut(auth)}>
          <LogOut size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />Sign Out
        </button>
      </div>
    </>
  );
}

function OwnerTools() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const change = async newRole => {
    setMsg(''); setErr(''); setBusy(true);
    const mail = email.trim().toLowerCase();
    try {
      const snap = await getDocs(query(collection(db, 'users'), where('email', '==', mail)));
      if (snap.empty) setErr('No account found with that email.');
      else {
        await Promise.all(snap.docs.map(d => updateDoc(d.ref, { role: newRole, updatedAt: serverTimestamp() })));
        setMsg(`${mail} is now ${newRole === 'admin' ? 'an admin' : 'a customer'}.`);
      }
    } catch (ex) {
      setErr(ex.message);
    }
    setBusy(false);
  };

  return (
    <div className="glass pad" style={{ marginTop: 16 }}>
      <h3 className="section-title" style={{ margin: '0 0 8px' }}>Owner tools</h3>
      <label>Customer email</label>
      <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="customer@email.com" />
      {err && <p className="err" style={{ marginTop: 14 }}>{err}</p>}
      {msg && <p className="ok" style={{ marginTop: 14 }}>{msg}</p>}
      <div className="stack">
        <button className="btn" disabled={busy || !email} onClick={() => change('admin')}>Make admin</button>
        <button className="btn ghost" disabled={busy || !email} onClick={() => change('customer')}>Remove admin</button>
      </div>
    </div>
  );
}
