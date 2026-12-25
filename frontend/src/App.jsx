import { useEffect, useState } from 'react';
import API from './api';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  // Login / Register state
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');

  // Books & Search/Filter state
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('All');

  // Admin: Add Book state
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [price, setPrice] = useState('');
  const [bookGenre, setBookGenre] = useState('Programming');
  const [stock, setStock] = useState('');

  // Orders & Notification message
  const [myOrders, setMyOrders] = useState([]);
  const [message, setMessage] = useState('');

  const fetchBooks = async () => {
    try {
      const res = await API.get('/books', { params: { search, genre } });
      setBooks(res.data);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Books load nahi ho paayin');
    }
  };

  const fetchMyOrders = async () => {
    if (!localStorage.getItem('token')) return;
    try {
      const res = await API.get('/orders/my');
      setMyOrders(res.data);
    } catch {
      // Ignore if not logged in
    }
  };

  useEffect(() => {
    fetchBooks();
  }, [search, genre]);

  useEffect(() => {
    if (user) fetchMyOrders();
  }, [user]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      if (isRegister) {
        await API.post('/auth/register', { name, email, password, role });
        setMessage('Account ban gaya! Ab login karein.');
        setIsRegister(false);
        setPassword('');
      } else {
        const res = await API.post('/auth/login', { email, password });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        setUser(res.data.user);
        setMessage(`Welcome back, ${res.data.user.name}!`);
      }
    } catch (err) {
      setMessage(err.response?.data?.message || 'Authentication error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setMyOrders([]);
    setMessage('Aap logout ho gaye hain.');
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await API.post('/books', {
        title,
        author,
        price: Number(price),
        genre: bookGenre,
        stock: Number(stock),
      });
      setTitle('');
      setAuthor('');
      setPrice('');
      setStock('');
      setMessage('Nayi book catalog mein add ho gayi!');
      fetchBooks();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Book add nahi hui');
    }
  };

  const handleDeleteBook = async (id) => {
    try {
      await API.delete(`/books/${id}`);
      setMessage('Book catalog se hata di gayi.');
      fetchBooks();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Delete nahi ho paaya');
    }
  };

  const handleOrderBook = async (bookId) => {
    if (!user) {
      setMessage('Order place karne ke liye pehle login karein.');
      return;
    }
    try {
      await API.post('/orders', {
        items: [{ bookId, quantity: 1 }],
        shippingAddress: 'Default Address',
      });
      setMessage('Order confirm ho gaya aur stock update ho gaya!');
      fetchBooks();
      fetchMyOrders();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Order place nahi ho paaya');
    }
  };

  return (
    <div>
      {/* Sticky Top Navbar */}
      <nav className="navbar">
        <div className="nav-inner">
          <div className="brand">
            <div className="brand-badge">📚</div>
            <span>KitabGhar Bookstore</span>
          </div>

          {user ? (
            <div className="user-pill">
              <span>Hello, <strong>{user.name}</strong></span>
              <span className="role-tag">{user.role}</span>
              <button onClick={handleLogout} className="btn btn-logout">Logout</button>
            </div>
          ) : (
            <span style={{ color: '#fde68a', fontSize: '0.9rem' }}>Online Book Store</span>
          )}
        </div>
      </nav>

      <div className="container">
        {/* Hero Banner */}
        <div className="hero">
          <div>
            <h1>Discover Your Next Great Read</h1>
            <p>Browse curated books, order instantly with live stock tracking, and manage inventory.</p>
          </div>
          <div className="hero-stat">
            <span>{books.length}</span>
            Books Available
          </div>
        </div>

        {/* Toast Message */}
        {message && <div className="toast">{message}</div>}

        {/* Login / Register Box */}
        {!user && (
          <form onSubmit={handleAuthSubmit} className="glass-card">
            <h3 className="section-title">
              {isRegister ? 'Create New Account' : 'Member & Admin Login'}
            </h3>
            <div className="form-row">
              {isRegister && (
                <input
                  className="input"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              )}
              <input
                className="input"
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                className="input"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {isRegister && (
                <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="user">Customer (User)</option>
                  <option value="admin">Store Admin</option>
                </select>
              )}
              <button type="submit" className="btn btn-primary">
                {isRegister ? 'Create Account' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => setIsRegister(!isRegister)}
                className="btn btn-ghost"
              >
                {isRegister ? 'Already registered? Login' : 'New here? Register'}
              </button>
            </div>
          </form>
        )}

        {/* Admin Panel: Add Book */}
        {user?.role === 'admin' && (
          <form onSubmit={handleAddBook} className="glass-card">
            <h3 className="section-title">Admin Inventory: Add New Book</h3>
            <div className="form-row">
              <input className="input" placeholder="Book Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
              <input className="input" placeholder="Author Name" value={author} onChange={(e) => setAuthor(e.target.value)} required />
              <input className="input" type="number" placeholder="Price (₹)" value={price} onChange={(e) => setPrice(e.target.value)} required style={{ width: '120px' }} />
              <select className="input" value={bookGenre} onChange={(e) => setBookGenre(e.target.value)}>
                <option value="Programming">Programming</option>
                <option value="Fiction">Fiction</option>
                <option value="Business">Business</option>
                <option value="Science">Science</option>
              </select>
              <input className="input" type="number" placeholder="Stock" value={stock} onChange={(e) => setStock(e.target.value)} required style={{ width: '110px' }} />
              <button type="submit" className="btn btn-primary">+ Add Book</button>
            </div>
          </form>
        )}

        {/* Search & Genre Filter */}
        <div className="search-bar">
          <input
            className="input input-search"
            placeholder="🔍 Search by book title or author..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="input" value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="All">All Genres</option>
            <option value="Programming">Programming</option>
            <option value="Fiction">Fiction</option>
            <option value="Business">Business</option>
            <option value="Science">Science</option>
          </select>
        </div>

        {/* Books Grid */}
        <h3 className="books-heading">Featured Book Collection</h3>
        {books.length === 0 ? (
          <div className="glass-card">
            <p>Abhi koi book nahi mili. Admin account se nayi book add karein!</p>
          </div>
        ) : (
          <div className="books-grid">
            {books.map((b) => (
              <div key={b._id} className="book-card">
                <div className="book-cover">
                  <span className="genre-chip">{b.genre}</span>
                  <h4>{b.title}</h4>
                </div>
                <div className="book-body">
                  <p className="book-author">by <strong>{b.author}</strong></p>

                  <div className="book-meta">
                    <span className="price">₹{b.price}</span>
                    <span className={`stock-badge ${b.stock > 0 ? 'stock-in' : 'stock-out'}`}>
                      {b.stock > 0 ? `${b.stock} in stock` : 'Out of Stock'}
                    </span>
                  </div>

                  <div className="card-actions">
                    <button
                      disabled={b.stock < 1}
                      onClick={() => handleOrderBook(b._id)}
                      className="btn btn-buy"
                    >
                      {b.stock < 1 ? 'Sold Out' : 'Buy Now'}
                    </button>
                    {user?.role === 'admin' && (
                      <button
                        onClick={() => handleDeleteBook(b._id)}
                        className="btn btn-danger"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* My Orders Section */}
        {user && (
          <div className="glass-card" style={{ marginTop: '30px' }}>
            <h3 className="section-title">My Order History</h3>
            {myOrders.length === 0 ? (
              <p style={{ color: '#64748b' }}>Aapne abhi tak koi order place nahi kiya hai.</p>
            ) : (
              myOrders.map((ord) => (
                <div key={ord._id} className="order-item">
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>
                      {ord.items.map((i) => `${i.title} (×${i.quantity})`).join(', ')}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '2px' }}>
                      Order Total: <strong>₹{ord.totalAmount}</strong>
                    </div>
                  </div>
                  <span className="status-pill">{ord.status}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}