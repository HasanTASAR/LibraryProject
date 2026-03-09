import { useState, useEffect } from 'react'
import axios from 'axios'

function App() {
  const [activeTab, setActiveTab] = useState('books')
  const [books, setBooks] = useState([])
  const [members, setMembers] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedMemberId, setSelectedMemberId] = useState({})
  
  // --- YENİ: FİLTRELEME İÇİN STATE ---
  const [selectedFilter, setSelectedFilter] = useState(null) // null ise hepsini göster
  
  const [newBook, setNewBook] = useState({ title: '', author: '', category_id: '' })
  const [newMember, setNewMember] = useState({ full_name: '', email: '', phone: '' })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = () => {
    axios.get('http://127.0.0.1:8000/books').then(res => setBooks(res.data))
    axios.get('http://127.0.0.1:8000/members').then(res => setMembers(res.data))
    axios.get('http://127.0.0.1:8000/categories').then(res => setCategories(res.data))
  }

  // --- KİTAPLARI FİLTRELEME MANTIĞI ---
  const filteredBooks = selectedFilter 
    ? books.filter(b => b.category_id === parseInt(selectedFilter))
    : books

  const handleAddBook = (e) => {
    e.preventDefault()
    axios.post(`http://127.0.0.1:8000/books?title=${newBook.title}&author=${newBook.author}&category_id=${newBook.category_id}`)
      .then(() => { setNewBook({ title: '', author: '', category_id: '' }); fetchData(); })
  }

  const handleDeleteBook = (id) => {
    if (window.confirm("Bu kitabı silmek istediğinize emin misiniz?")) {
      axios.delete(`http://127.0.0.1:8000/books/${id}`).then(() => fetchData())
    }
  }

  const handleBorrow = (bookId) => {
    const memberId = selectedMemberId[bookId]
    if (!memberId) return alert("Lütfen bir üye seçin!")
    axios.patch(`http://127.0.0.1:8000/books/${bookId}/borrow/${memberId}`).then(() => fetchData())
  }

  const handleReturn = (bookId) => {
    axios.patch(`http://127.0.0.1:8000/books/${bookId}/return`).then(() => fetchData())
  }

  const handleAddMember = (e) => {
    e.preventDefault()
    axios.post(`http://127.0.0.1:8000/members?full_name=${newMember.full_name}&email=${newMember.email}&phone=${newMember.phone}`)
      .then(() => { setNewMember({ full_name: '', email: '', phone: '' }); fetchData(); })
  }

  const handleDeleteMember = (id) => {
    if (window.confirm("Bu üyeyi silmek istediğinize emin misiniz?")) {
      axios.delete(`http://127.0.0.1:8000/members/${id}`).then(() => fetchData())
    }
  }

  return (
    <div style={{ padding: '30px', fontFamily: 'sans-serif', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ textAlign: 'center', color: '#2c3e50' }}>Lib-Tech Kütüphane Yönetimi</h1>
      
      <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '30px' }}>
        <button onClick={() => setActiveTab('books')} style={tabBtn(activeTab === 'books', '#3498db')}>📚 Kitaplar</button>
        <button onClick={() => setActiveTab('members')} style={tabBtn(activeTab === 'members', '#2ecc71')}>👥 Üyeler</button>
      </div>

      {activeTab === 'books' ? (
        <section>
          <form onSubmit={handleAddBook} style={formStyle}>
            <input placeholder="Kitap Adı" value={newBook.title} onChange={e => setNewBook({...newBook, title: e.target.value})} />
            <input placeholder="Yazar" value={newBook.author} onChange={e => setNewBook({...newBook, author: e.target.value})} />
            <select 
              value={newBook.category_id} 
              onChange={e => setNewBook({...newBook, category_id: e.target.value})}
              style={{padding: '10px', borderRadius: '4px', border: '1px solid #ccc'}}
            >
              <option value="">Kategori Seçin...</option>
              {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </select>
            <button type="submit" style={addBtn('#3498db')}>Kitap Ekle</button>
          </form>

          {/* --- YENİ: FİLTRELEME BUTONLARI --- */}
          <div style={{ marginBottom: '20px', display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
            <button onClick={() => setSelectedFilter(null)} style={filterBtn(!selectedFilter)}>Hepsi</button>
            {categories.map(cat => (
              <button 
                key={cat.id} 
                onClick={() => setSelectedFilter(cat.id)} 
                style={filterBtn(selectedFilter === cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <table width="100%" style={tableStyle}>
            <thead>
              <tr style={thStyle}>
                <th>Kitap</th>
                <th>Yazar</th>
                <th>Kategori</th> {/* Yeni Sütun */}
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {filteredBooks.map(b => (
                <tr key={b.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={tdStyle}>{b.title}</td>
                  <td style={tdStyle}>{b.author}</td>
                  <td style={tdStyle}>
                    {/* Kategori ID'sini isme çeviriyoruz */}
                    {categories.find(c => c.id === b.category_id)?.name || "-"}
                  </td>
                  <td style={tdStyle}>{b.is_borrowed ? "🔴 Ödünçte" : "🟢 Mevcut"}</td>
                  <td style={tdStyle}>
                    <div style={{display: 'flex', gap: '5px', alignItems: 'center'}}>
                      {!b.is_borrowed ? (
                        <>
                          <select onChange={(e) => setSelectedMemberId({...selectedMemberId, [b.id]: e.target.value})} style={{padding: '4px'}}>
                            <option value="">Üye Seç...</option>
                            {members.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                          </select>
                          <button onClick={() => handleBorrow(b.id)} style={smBtn('#27ae60')}>Ver</button>
                        </>
                      ) : (
                        <button onClick={() => handleReturn(b.id)} style={smBtn('#34495e')}>İade Al</button>
                      )}
                      <button onClick={() => handleDeleteBook(b.id)} style={smBtn('#e74c3c')}>Sil</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <section>
          {/* Üye işlemleri aynı kalıyor... */}
          <form onSubmit={handleAddMember} style={formStyle}>
            <input placeholder="Ad Soyad" value={newMember.full_name} onChange={e => setNewMember({...newMember, full_name: e.target.value})} />
            <input placeholder="Email" value={newMember.email} onChange={e => setNewMember({...newMember, email: e.target.value})} />
            <input placeholder="Telefon" value={newMember.phone} onChange={e => setNewMember({...newMember, phone: e.target.value})} />
            <button type="submit" style={addBtn('#2ecc71')}>Üye Kaydet</button>
          </form>
          <table width="100%" style={tableStyle}>
            <thead><tr style={thStyle}><th>ID</th><th>Ad Soyad</th><th>Email</th><th>İşlem</th></tr></thead>
            <tbody>
              {members.map(m => (
                <tr key={m.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={tdStyle}>{m.id}</td>
                  <td style={tdStyle}>{m.full_name}</td>
                  <td style={tdStyle}>{m.email}</td>
                  <td style={tdStyle}>
                    <button onClick={() => handleDeleteMember(m.id)} style={smBtn('#e74c3c')}>Üyeyi Sil</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}

// STİLLER
const tabBtn = (active, color) => ({ padding: '10px 20px', cursor: 'pointer', backgroundColor: active ? color : '#eee', color: active ? 'white' : 'black', border: 'none', borderRadius: '5px' });
const filterBtn = (active) => ({ padding: '5px 12px', cursor: 'pointer', backgroundColor: active ? '#34495e' : '#ecf0f1', color: active ? 'white' : 'black', border: '1px solid #bdc3c7', borderRadius: '20px', fontSize: '13px' });
const formStyle = { display: 'flex', gap: '10px', marginBottom: '20px' };
const addBtn = (bg) => ({ backgroundColor: bg, color: 'white', border: 'none', padding: '10px', cursor: 'pointer', borderRadius: '4px' });
const smBtn = (bg) => ({ backgroundColor: bg, color: 'white', border: 'none', padding: '5px 10px', cursor: 'pointer', borderRadius: '4px' });
const tableStyle = { borderCollapse: 'collapse', marginTop: '10px' };
const thStyle = { backgroundColor: '#f8f9fa', textAlign: 'left', borderBottom: '2px solid #ddd', padding: '10px' };
const tdStyle = { padding: '10px', borderBottom: '1px solid #eee' };

export default App