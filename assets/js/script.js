/* ===========================
   assets/js/script.js
   Main JS: auth, cart, fetch products, UI
   =========================== */

document.addEventListener('DOMContentLoaded', () => {

  /* ---------- AUTH: Register & Login ---------- */
  const registerForm = document.getElementById('registerForm');
  const loginForm = document.getElementById('loginForm');

  function saveUser(userObj) {
    localStorage.setItem('QatreBookUser', JSON.stringify(userObj));
  }

  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      registerForm.querySelectorAll('input').forEach(i => i.classList.remove('is-invalid'));

      const name = document.getElementById('name');
      const email = document.getElementById('email');
      const password = document.getElementById('password');
      const confirmPassword = document.getElementById('confirmPassword');

      let valid = true;
      if (!name.value.trim()) { name.classList.add('is-invalid'); valid = false; }
      const emailPattern = /^[^ ]+@[^ ]+\.[a-z]{2,}$/i;
      if (!email.value.match(emailPattern)) { email.classList.add('is-invalid'); valid = false; }
      if (password.value.length < 6) { password.classList.add('is-invalid'); valid = false; }
      if (password.value !== confirmPassword.value || !confirmPassword.value) { confirmPassword.classList.add('is-invalid'); valid = false; }

      if (!valid) return;

      const user = { name: name.value.trim(), email: email.value.trim(), password: password.value };
      saveUser(user);
      alert('Registration successful! 🎉 Redirecting to dashboard.');
      window.location.href = 'dashboard.html';
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      loginForm.querySelectorAll('input').forEach(i => i.classList.remove('is-invalid'));

      const email = document.getElementById('loginEmail');
      const password = document.getElementById('loginPassword');

      let valid = true;
      if (!email.value.trim()) { email.classList.add('is-invalid'); valid = false; }
      if (!password.value.trim() || password.value.length < 6) { password.classList.add('is-invalid'); valid = false; }
      if (!valid) return;

      const stored = JSON.parse(localStorage.getItem('QatreBookUser'));
      if (!stored || stored.email !== email.value.trim() || stored.password !== password.value) {
        alert('Invalid credentials. Check email and password.');
        return;
      }

      alert(`Welcome back, ${stored.name}! Redirecting...`);
      window.location.href = 'dashboard.html';
    });
  }

  /* ---------- DASHBOARD ---------- */
  const welcomeMsg = document.getElementById('welcomeMsg');
  if (welcomeMsg) {
    const user = JSON.parse(localStorage.getItem('QatreBookUser'));
    if (user && user.name) {
      welcomeMsg.textContent = `Welcome, ${user.name}!`;
    } else {
      window.location.href = 'login.html';
    }
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('QatreBookUser');
      window.location.href = 'login.html';
    });
  }

  /* ---------- CART SYSTEM ---------- */
  function getCart() {
    return JSON.parse(localStorage.getItem('QatreBookCart') || '[]');
  }

  function saveCart(cart) {
    localStorage.setItem('QatreBookCart', JSON.stringify(cart));
    updateCartBadge();
  }

  function updateCartBadge() {
    const cart = getCart();
    const totalQty = cart.reduce((s, it) => s + it.qty, 0);
    document.querySelectorAll('.cart-badge').forEach(b => b.textContent = totalQty);
  }

  document.body.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.add-to-cart');
    if (!addBtn) return;

    const item = {
      id: addBtn.dataset.id,
      title: addBtn.dataset.title,
      author: addBtn.dataset.author,
      price: parseFloat(addBtn.dataset.price) || 0,
      img: addBtn.dataset.img || '',
      qty: 1
    };

    const cart = getCart();
    const existing = cart.find(c => c.id === item.id);
    if (existing) existing.qty += 1;
    else cart.push(item);
    saveCart(cart);

    addBtn.classList.add('btn-added');
    setTimeout(() => addBtn.classList.remove('btn-added'), 600);
  });

  if (document.getElementById('cartTableBody')) {
    renderCartPage();
  }

  function renderCartPage() {
    const tbody = document.getElementById('cartTableBody');
    const totalEl = document.getElementById('cartTotal');
    const cart = getCart();
    if (!tbody || !totalEl) return;

    tbody.innerHTML = '';
    if (cart.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4">Your cart is empty.</td></tr>`;
      totalEl.textContent = '$0.00';
      return;
    }
    let total = 0;
    cart.forEach((it, idx) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><img src="${it.img}" alt="${it.title}" style="width:60px;border-radius:6px"/></td>
        <td>${it.title}</td>
        <td>${it.author}</td>
        <td>$${it.price.toFixed(2)}</td>
        <td><input type="number" min="1" value="${it.qty}" class="form-control qty-input" data-idx="${idx}" style="width:90px"/></td>
        <td><button class="btn btn-sm btn-danger remove-item" data-idx="${idx}"><i class="fa-solid fa-trash"></i></button></td>
      `;
      tbody.appendChild(row);
      total += it.price * it.qty;
    });
    totalEl.textContent = `$${total.toFixed(2)}`;
  }

  document.body.addEventListener('input', (e) => {
    if (e.target.classList.contains('qty-input')) {
      const idx = parseInt(e.target.dataset.idx, 10);
      const val = parseInt(e.target.value, 10);
      const cart = getCart();
      if (val >= 1) {
        cart[idx].qty = val;
        saveCart(cart);
        renderCartPage();
      }
    }
  });

  document.body.addEventListener('click', (e) => {
    const rem = e.target.closest('.remove-item');
    if (!rem) return;
    const idx = parseInt(rem.dataset.idx, 10);
    const cart = getCart();
    cart.splice(idx, 1);
    saveCart(cart);
    renderCartPage();
  });

  updateCartBadge();

  /* ---------- FETCH BOOKS ---------- */
  const bookList = document.getElementById('book-list');
  if (bookList) {
    loadAndRenderBooks();
  }

  async function loadAndRenderBooks() {
    const list = document.getElementById('book-list');
    if (!list) return;

    try {
      list.innerHTML = '<div class="text-center py-5">Loading books...</div>';
      const res = await fetch('assets/data/books.json', {cache: "no-store"});
      if (!res.ok) throw new Error('Failed to load books.json');
      const books = await res.json();

      list.innerHTML = '';
      const modalContainer = document.createElement('div');
      modalContainer.id = 'dynamicModals';
      document.body.appendChild(modalContainer);

      books.forEach(book => {
        const col = document.createElement('div');
        col.className = 'col-md-4 mb-4';
        col.innerHTML = `
          <div class="card h-100 shadow-sm">
            <img src="${book.img}" class="card-img-top" alt="${book.title} by ${book.author}" />
            <div class="card-body d-flex flex-column">
              <h5 class="card-title">${book.title}</h5>
              <p class="text-muted mb-3">by ${book.author}</p>
              <div class="mt-auto d-flex justify-content-between gap-2">
                <button class="btn btn-outline-primary view-details" data-bs-toggle="modal" data-bs-target="#bookModal-${book.id}"><i class="fa-solid fa-info-circle"></i> Details</button>
                <button class="btn btn-primary add-to-cart"
                  data-id="${book.id}"
                  data-title="${book.title}"
                  data-author="${book.author}"
                  data-price="${book.price}"
                  data-img="${book.img}">
                  <i class="fa-solid fa-cart-plus"></i> Add to Cart
                </button>
              </div>
            </div>
          </div>
        `;
        list.appendChild(col);
      });

    } catch (err) {
      console.error(err);
      list.innerHTML = '<div class="text-center text-danger py-5">Failed to load books.</div>';
    }
  }

  /* ---------- CONTACT FORM VALIDATION ---------- */
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      contactForm.querySelectorAll('input, textarea').forEach(i => i.classList.remove('is-invalid'));

      const name = document.getElementById('name');
      const email = document.getElementById('email');
      const message = document.getElementById('message');

      let valid = true;
      if (!name.value.trim()) { name.classList.add('is-invalid'); valid = false; }
      const emailPattern = /^[^ ]+@[^ ]+\.[a-z]{2,}$/i;
      if (!email.value.match(emailPattern)) { email.classList.add('is-invalid'); valid = false; }
      if (!message.value.trim()) { message.classList.add('is-invalid'); valid = false; }

      if (!valid) return;

      alert('Your message has been sent! 🎉');
      contactForm.reset();
    });
  }

}); // DOMContentLoaded
