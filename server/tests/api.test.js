import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { after, before, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

// Configure isolated test environment BEFORE importing app
const TEST_DB = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/amazon_clone_3d_unit_test'
process.env.MONGO_URI = TEST_DB
process.env.JWT_SECRET = 'test_only_jwt_secret_not_for_production_1234567890'
process.env.RAZORPAY_KEY_SECRET = 'test_only_razorpay_hmac_secret_123456'
process.env.NODE_ENV = 'test'
process.env.CLIENT_URL = 'http://localhost:5173'

const { default: app } = await import('../app.js')
const { default: User } = await import('../models/User.js')
const { default: Product } = await import('../models/Product.js')
const { default: Order } = await import('../models/Order.js')
const { default: Cart } = await import('../models/Cart.js')
const { default: Review } = await import('../models/Review.js')

let server
let baseUrl = ''

const request = async (path, { method = 'GET', body, headers = {}, cookie = '' } = {}) => {
  const finalHeaders = { ...headers }
  let payload
  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  } else if (body instanceof FormData) {
    payload = body
  }
  if (cookie) finalHeaders.Cookie = cookie

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: finalHeaders,
    body: payload
  })

  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : []
  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await res.json() : await res.text()
  return { status: res.status, headers: res.headers, setCookie, data }
}

const cookieHeader = (setCookieArr) =>
  setCookieArr.map((c) => c.split(';')[0]).join('; ')

describe('NOVORA 3D Backend API, Security & SEO Integration Tests', () => {
  let adminCookie = ''
  let customerCookie = ''
  let customer2Cookie = ''
  let seededProduct
  let createdOrderId

  before(async () => {
    await mongoose.connect(TEST_DB)
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Cart.deleteMany({}),
      Review.deleteMany({})
    ])

    // Create isolated test admin directly
    const adminHash = await bcrypt.hash('TestAdmin#2026!', 10)
    await User.create({
      firstName: 'Test',
      lastName: 'Admin',
      name: 'Test Admin',
      email: 'admin.unit@test.local',
      password: adminHash,
      role: 'admin'
    })

    // Seed two products: one with 3D model, one low-stock for oversell test
    seededProduct = await Product.create({
      name: 'Aurelia Studio Pro Headphones',
      title: 'Aurelia Studio Pro Headphones',
      brand: 'Aurelia Audio',
      category: 'Audio',
      price: 2499,
      oldPrice: 2999,
      stock: 5,
      description: 'Active noise cancelling over-ear headphones with 3D concept viewer.',
      image: '/models/posters/headphones.png',
      images: ['/models/posters/headphones.png'],
      thumbnail: '/models/posters/headphones.png',
      featured: true,
      isFeatured: true,
      model3d: {
        modelUrl: '/models/headphones.glb',
        posterUrl: '/models/posters/headphones.png',
        label: 'Interactive 3D Concept Model',
        scale: 7.8,
        cameraPosition: [0, 0.25, 3.2],
        variants: [{ name: 'Midnight Navy', color: '#212936', metalness: 0.65, roughness: 0.28 }]
      }
    })

    await Product.create({
      name: 'Budget USB Cable',
      title: 'Budget USB Cable',
      brand: 'Aurelia Basics',
      category: 'Accessories',
      price: 299,
      stock: 2,
      description: 'Braided USB-C cable.',
      image: '/models/posters/smartphone.png',
      images: ['/models/posters/smartphone.png'],
      thumbnail: '/models/posters/smartphone.png'
    })

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address()
        baseUrl = `http://127.0.0.1:${addr.port}`
        resolve()
      })
    })
  })

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
  })

  describe('1. Health & SEO Endpoints', () => {
    it('GET /api/health returns 200 ok', async () => {
      const res = await request('/api/health')
      assert.equal(res.status, 200)
      assert.equal(res.data.status, 'ok')
    })

    it('GET /robots.txt disallows private & admin routes and points to sitemap', async () => {
      const res = await request('/robots.txt')
      assert.equal(res.status, 200)
      assert.match(res.data, /Disallow: \/admin/)
      assert.match(res.data, /Disallow: \/cart/)
      assert.match(res.data, /Disallow: \/checkout/)
      assert.match(res.data, /Sitemap: .+\/sitemap\.xml/)
    })

    it('GET /sitemap.xml returns valid XML containing seeded products and zero private routes', async () => {
      const res = await request('/sitemap.xml')
      assert.equal(res.status, 200)
      assert.match(res.headers.get('content-type') || '', /xml/)
      assert.match(res.data, new RegExp(`/product/${seededProduct._id}`))
      assert.doesNotMatch(res.data, /\/admin/)
      assert.doesNotMatch(res.data, /\/checkout/)
    })

    it('GET /models/headphones.glb serves GLB with model/gltf-binary content type', async () => {
      const res = await request('/models/headphones.glb')
      assert.equal(res.status, 200)
      assert.match(res.headers.get('content-type') || '', /model\/gltf-binary/)
    })
  })

  describe('2. Authentication, Password Security & RBAC', () => {
    it('registers a customer, hashes password with bcrypt, and sets HttpOnly cookie', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: {
          firstName: 'Asha',
          lastName: 'Verma',
          email: 'asha.customer@test.local',
          password: 'CustomerPass#123'
        }
      })
      assert.equal(res.status, 201)
      assert.equal(res.data.user.role, 'user')
      assert.equal(res.data.user.password, undefined)
      assert.ok(res.setCookie.some((c) => c.includes('token=') && c.includes('HttpOnly')))
      customerCookie = cookieHeader(res.setCookie)

      const dbUser = await User.findOne({ email: 'asha.customer@test.local' })
      assert.ok(dbUser.password.startsWith('$2a$') || dbUser.password.startsWith('$2b$'))
      assert.notEqual(dbUser.password, 'CustomerPass#123')
    })

    it('rejects duplicate registration with 400', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: {
          firstName: 'Asha',
          lastName: 'Duplicate',
          email: 'asha.customer@test.local',
          password: 'CustomerPass#123'
        }
      })
      assert.equal(res.status, 400)
    })

    it('registers a second customer for IDOR ownership testing', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: {
          firstName: 'Rohan',
          lastName: 'Mehta',
          email: 'rohan.customer@test.local',
          password: 'CustomerPass#456'
        }
      })
      assert.equal(res.status, 201)
      customer2Cookie = cookieHeader(res.setCookie)
    })

    it('rejects invalid credentials with 401', async () => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        body: { email: 'asha.customer@test.local', password: 'WrongPassword!' }
      })
      assert.equal(res.status, 401)
    })

    it('blocks unauthenticated access to protected routes with 401', async () => {
      const res = await request('/api/auth/profile')
      assert.equal(res.status, 401)
    })

    it('blocks customer from admin login (403) and admin endpoints (403)', async () => {
      const adminLoginRes = await request('/api/auth/admin/login', {
        method: 'POST',
        body: { email: 'asha.customer@test.local', password: 'CustomerPass#123' }
      })
      assert.equal(adminLoginRes.status, 403)

      const statsRes = await request('/api/admin/stats', { cookie: customerCookie })
      assert.equal(statsRes.status, 403)
    })

    it('blocks hardcoded admin@gmail.com backdoor attempt', async () => {
      const res = await request('/api/auth/admin/login', {
        method: 'POST',
        body: { email: 'admin@gmail.com', password: 'anypassword' }
      })
      assert.equal(res.status, 401)
    })

    it('prevents mass-assignment privilege escalation on PUT /api/auth/profile', async () => {
      const res = await request('/api/auth/profile', {
        method: 'PUT',
        cookie: customerCookie,
        body: { firstName: 'AshaUpdated', role: 'admin', isBlocked: false }
      })
      assert.equal(res.status, 200)
      assert.equal(res.data.user.role, 'user')
      const dbUser = await User.findOne({ email: 'asha.customer@test.local' })
      assert.equal(dbUser.role, 'user')
    })

    it('sanitizes NoSQL $ne operator injection in login body', async () => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        body: { email: { $ne: null }, password: { $ne: null } }
      })
      assert.ok(res.status === 400 || res.status === 401)
    })

    it('allows real admin login and grants access to /api/admin/stats', async () => {
      const res = await request('/api/auth/admin/login', {
        method: 'POST',
        body: { email: 'admin.unit@test.local', password: 'TestAdmin#2026!' }
      })
      assert.equal(res.status, 200)
      assert.equal(res.data.user.role, 'admin')
      adminCookie = cookieHeader(res.setCookie)

      const statsRes = await request('/api/admin/stats', { cookie: adminCookie })
      assert.equal(statsRes.status, 200)
      assert.equal(statsRes.data.stats.totalProducts, 2)
      assert.equal(statsRes.data.stats.models3dCount, 1)
    })
  })

  describe('3. Products, Search Regex Safety, 3D Filtering & Admin CRUD', () => {
    it('handles hostile regex characters in search query without 500 error', async () => {
      const res = await request('/api/products?q=' + encodeURIComponent('([a-z+]+$'))
      assert.equal(res.status, 200)
      assert.ok(Array.isArray(res.data.products))
    })

    it('filters 3D-enabled products via ?has3d=true', async () => {
      const res = await request('/api/products?has3d=true')
      assert.equal(res.status, 200)
      assert.equal(res.data.products.length, 1)
      assert.equal(res.data.products[0].model3d.modelUrl, '/models/headphones.glb')
    })

    it('admin creates, updates (including 3D model), and deletes a product', async () => {
      const createRes = await request('/api/admin/products', {
        method: 'POST',
        cookie: adminCookie,
        body: {
          name: 'Test Mechanical Keyboard',
          brand: 'Aurelia',
          category: 'Electronics',
          price: 4999,
          stock: 10,
          description: 'Tactile keyboard for testing.',
          image: '/models/posters/laptop.png',
          model3d: { modelUrl: '/models/laptop.glb', posterUrl: '/models/posters/laptop.png' }
        }
      })
      assert.equal(createRes.status, 201)
      const createdId = createRes.data.product._id
      assert.equal(createRes.data.product.model3d.modelUrl, '/models/laptop.glb')

      const updateRes = await request(`/api/admin/products/${createdId}`, {
        method: 'PUT',
        cookie: adminCookie,
        body: { price: 4599, stock: 12, model3d: null }
      })
      assert.equal(updateRes.status, 200)
      assert.equal(updateRes.data.product.price, 4599)
      assert.equal(updateRes.data.product.model3d, undefined)

      const delRes = await request(`/api/admin/products/${createdId}`, {
        method: 'DELETE',
        cookie: adminCookie
      })
      assert.equal(delRes.status, 200)
    })

    it('rejects non-image file upload via Multer MIME filter', async () => {
      const fd = new FormData()
      fd.append('image', new Blob(['#!/bin/sh\necho pwn'], { type: 'text/plain' }), 'evil.sh')
      const res = await request(`/api/admin/products/${seededProduct._id}/image`, {
        method: 'POST',
        cookie: adminCookie,
        body: fd
      })
      assert.equal(res.status, 400)
    })
  })

  describe('4. Cart, Server-Side Price Integrity, Atomic Inventory & Order Ownership', () => {
    it('rejects invalid cart quantity (0 or negative)', async () => {
      const res = await request('/api/cart/add', {
        method: 'POST',
        cookie: customerCookie,
        body: { productId: String(seededProduct._id), qty: -5 }
      })
      assert.equal(res.status, 400)
    })

    it('recomputes price, GST (18%), shipping server-side — ignoring tampered client price/total/paymentStatus', async () => {
      const res = await request('/api/orders', {
        method: 'POST',
        cookie: customerCookie,
        body: {
          items: [
            {
              productId: String(seededProduct._id),
              title: 'Hacked ₹1 Item',
              price: 1, // TAMPERED! Real price is 2499
              quantity: 2
            }
          ],
          address: {
            fullName: 'Asha Verma',
            addressLine1: '14 MG Road',
            city: 'Bengaluru',
            state: 'Karnataka',
            zip: '560001',
            phone: '9876543210'
          },
          paymentMethod: 'Cash on Delivery',
          paymentStatus: 'Paid', // TAMPERED! Must become Pending without valid Razorpay HMAC
          gst: 0,
          shippingCost: 0,
          total: 2 // TAMPERED!
        }
      })
      assert.equal(res.status, 201)
      const order = res.data.order
      createdOrderId = order._id

      // Expected: subtotal = 2499 * 2 = 4998; GST 18% = 899.64; shipping = 0 (>= 999); total = 5897.64
      assert.equal(order.items[0].price, 2499)
      assert.equal(order.gst, 899.64)
      assert.equal(order.shippingCost, 0)
      assert.equal(order.total, 5897.64)
      assert.equal(order.paymentStatus, 'Pending')

      // Verify atomic inventory decrement (5 -> 3)
      const updatedProd = await Product.findById(seededProduct._id)
      assert.equal(updatedProd.stock, 3)
    })

    it('rejects oversell order cleanly without causing negative inventory', async () => {
      const res = await request('/api/orders', {
        method: 'POST',
        cookie: customerCookie,
        body: {
          items: [{ productId: String(seededProduct._id), quantity: 10 }],
          address: {
            fullName: 'Asha Verma',
            addressLine1: '14 MG Road',
            city: 'Bengaluru',
            state: 'Karnataka',
            zip: '560001',
            phone: '9876543210'
          },
          paymentMethod: 'Cash on Delivery'
        }
      })
      assert.equal(res.status, 400)
      assert.match(res.data.message, /Insufficient stock/i)
      const checkProd = await Product.findById(seededProduct._id)
      assert.equal(checkProd.stock, 3)
    })

    it('rejects even signed gateway details at the offline order endpoint', async () => {
      const orderId = 'order_test_999'
      const paymentId = 'pay_test_999'
      const validSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex')

      const res = await request('/api/orders', {
        method: 'POST',
        cookie: customerCookie,
        body: {
          items: [{ productId: String(seededProduct._id), quantity: 1 }],
          address: {
            fullName: 'Asha Verma',
            addressLine1: '14 MG Road',
            city: 'Bengaluru',
            state: 'Karnataka',
            zip: '560001',
            phone: '9876543210'
          },
          paymentMethod: 'Razorpay',
          paymentInfo: { orderId, paymentId, signature: validSig }
        }
      })
      assert.equal(res.status, 400)
      assert.equal((await Product.findById(seededProduct._id)).stock, 3)
    })

    it('merges guest finishes once and preserves them independently', async () => {
      const productId = String(seededProduct._id)
      await Product.updateOne({ _id: productId }, { $push: { 'model3d.variants': { name: 'Silver', color: '#aaa' } } })
      const post = (path, body) => request('/api/cart/' + path, { method: 'POST', cookie: customerCookie, body })
      assert.equal((await post('add', { productId, finish: 'Blue' })).status, 400)
      assert.equal((await post('add', { productId, finish: 'Silver' })).status, 200)
      const guest = { mergeId: crypto.randomUUID(), items: [{ productId, qty: 1, finish: 'Midnight Navy' }] }
      await post('merge', guest)
      const merged = await post('merge', guest)
      assert.deepEqual(merged.data.cart.items.map(i => [i.finish, i.qty]), [['Silver', 1], ['Midnight Navy', 1]])
      assert.equal((await post('add', { productId, finish: 'Silver', qty: 2 })).status, 400)
      const removed = await request('/api/cart/' + productId + '?finish=Silver', { method: 'DELETE', cookie: customerCookie })
      assert.deepEqual(removed.data.cart.items.map(i => i.finish), ['Midnight Navy'])
    })

    it('reserves server-priced stock, verifies capture and reconciles one order on retries', async t => {
      const info = await mongoose.connection.db.admin().command({ hello: 1 })
      if (!info.setName && info.msg !== 'isdbgrid') return t.skip('Payment integration requires a replica set')
      const { default: Intent } = await import('../models/PaymentIntent.js')
      const { expireReservations } = await import('../utils/payment.js')
      await Intent.init()
      const productId = String(seededProduct._id)
      const stock = async () => (await Product.findById(productId)).stock
      const payload = {
        checkoutId: crypto.randomUUID(), expectedPaise: 294882,
        address: { fullName: 'Test Shopper', addressLine1: 'Test Road', city: 'Delhi', state: 'Delhi', zip: '110001', phone: '0000000000' },
        items: [{ productId, finish: 'Midnight Navy', quantity: 1, price: 1 }]
      }
      const post = (path, body, cookie = customerCookie) => request('/api/payment/' + path, { method: 'POST', body, cookie })
      const payment = { id: 'pay_test_123', captured: true, status: 'captured', currency: 'INR', amount: 294882 }
      let created = 0
      app.locals.testGateway = {
        orders: { create: async options => ({ ...options, id: 'order_' + ++created }) },
        payments: { fetch: async () => payment }
      }
      t.after(() => { delete app.locals.testGateway })
      const start = () => post('create-order', payload)
      assert.equal((await post('create-order', { ...payload, expectedPaise: 100 })).status, 409)
      assert.equal(await stock(), 3)
      const first = await start()
      assert.equal(first.status, 200, first.data.message)
      assert.equal(first.data.order.amount, 294882)
      assert.equal((await post('create-order', { ...payload,
        address: { ...payload.address, city: 'Other' }
      })).status, 409)
      assert.equal((await start()).data.order.id, first.data.order.id)
      assert.equal(await stock(), 2)
      const cancel = () => post('cancel', { razorpay_order_id: first.data.order.id })
      await cancel()
      await cancel()
      assert.equal(await stock(), 3)
      payload.checkoutId = crypto.randomUUID()
      const expired = await start()
      await Intent.updateOne({ gatewayId: expired.data.order.id }, { expiresAt: new Date(0) })
      await expireReservations()
      assert.equal(await stock(), 3)
      payload.checkoutId = crypto.randomUUID()
      payment.order_id = (await start()).data.order.id
      const signed = {
        razorpay_order_id: payment.order_id, razorpay_payment_id: payment.id,
        razorpay_signature: crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
          .update(payment.order_id + '|' + payment.id).digest('hex')
      }
      const verify = () => post('verify', signed)
      assert.equal((await post('verify', signed, customer2Cookie)).status, 404)
      assert.equal((await post('verify', { ...signed, razorpay_signature: 'invalid' })).status, 400)
      payment.amount = 5
      assert.equal((await verify()).status, 409)
      payment.amount = 294882
      payment.currency = 'USD'
      assert.equal((await verify()).status, 409)
      payment.currency = 'INR'
      payment.status = 'authorized'
      assert.equal((await verify()).status, 409)
      payment.status = 'captured'
      process.env.RAZORPAY_WEBHOOK_SECRET = 'test-local-only'
      const event = { event: 'payment.captured', payload: { payment: { entity: payment } } }
      const webhook = () => request('/api/payment/webhook', {
        method: 'POST', body: event, headers: {
          'x-razorpay-signature': crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
            .update(JSON.stringify(event)).digest('hex')
        }
      })
      assert.equal((await post('webhook', event)).status, 400)
      const [callback, push] = await Promise.all([verify(), webhook()])
      assert.equal(callback.status, 200, callback.data.message)
      assert.equal(push.status, 200)
      assert.equal((await webhook()).status, 200)
      assert.equal((await verify()).data.orderId, callback.data.orderId)
      const orders = await Order.find({ razorpayOrderId: payment.order_id })
      assert.equal(orders.length, 1)
      assert.equal(orders[0].items[0].finish, 'Midnight Navy')
      assert.equal(orders[0].paymentStatus, 'Paid')
      assert.equal(orders[0].total, 2948.82)
      assert.equal(await stock(), 2)
      assert.equal((await Cart.findOne({ user: orders[0].user })).items.length, 0)
      // A payment arriving after cancellation rechecks and reacquires stock once.
      payment.id = 'pay_delayed_123'
      payment.order_id = first.data.order.id
      assert.equal((await webhook()).status, 200)
      assert.equal((await webhook()).status, 200)
      assert.equal(await stock(), 1)
      assert.equal(await Order.countDocuments({ razorpayPaymentId: payment.id }), 1)
    })

    it('prevents IDOR: Customer 2 cannot read Customer 1 order (403)', async () => {
      const res = await request(`/api/orders/${createdOrderId}`, { cookie: customer2Cookie })
      assert.equal(res.status, 403)
    })

    it('allows owner and admin to read order and admin to update fulfillment status', async () => {
      const ownerRes = await request(`/api/orders/${createdOrderId}`, { cookie: customerCookie })
      assert.equal(ownerRes.status, 200)

      const adminStatusRes = await request(`/api/admin/orders/${createdOrderId}/status`, {
        method: 'PUT',
        cookie: adminCookie,
        body: { status: 'Shipped' }
      })
      assert.equal(adminStatusRes.status, 200)
      assert.equal(adminStatusRes.data.order.status, 'Shipped')
    })
  })

  describe('5. Real Reviews (Last 30 Days vs All-Time Summary) & Logout', () => {
    it('creates a real review and computes both all-time and 30-day rating summary', async () => {
      const createRes = await request(`/api/reviews/${seededProduct._id}`, {
        method: 'POST',
        cookie: customerCookie,
        body: {
          rating: 5,
          title: 'Crisp studio audio',
          comment: 'The 3D inspection matched the actual matte finish.'
        }
      })
      assert.equal(createRes.status, 201)

      const listRes = await request(`/api/reviews/${seededProduct._id}`)
      assert.equal(listRes.status, 200)
      assert.equal(listRes.data.summary.allTimeCount, 1)
      assert.equal(listRes.data.summary.allTimeAvg, 5)
      assert.equal(listRes.data.summary.last30DaysCount, 1)
    })

    it('clears auth cookie on POST /api/auth/logout', async () => {
      const res = await request('/api/auth/logout', { method: 'POST', cookie: customerCookie })
      assert.equal(res.status, 200)
      assert.ok(res.setCookie.some((c) => c.includes('token=;') || c.includes('Expires=Thu, 01 Jan 1970')))
    })
  })

  describe('6. Admin 3D Product Asset Management & Security Validation', () => {
    it('blocks non-admin access to GET /api/admin/3d-assets and PUT 3d-config (403)', async () => {
      const r1 = await request('/api/admin/3d-assets', { cookie: customer2Cookie })
      assert.equal(r1.status, 403)

      const r2 = await request(`/api/admin/products/${seededProduct._id}/3d-config`, {
        method: 'PUT',
        cookie: customer2Cookie,
        body: { scale: 1.2 }
      })
      assert.equal(r2.status, 403)
    })

    it('returns live 3D asset audit overview and updates 3D config for admin', async () => {
      const overview = await request('/api/admin/3d-assets', { cookie: adminCookie })
      assert.equal(overview.status, 200)
      assert.ok(overview.data.summary.totalProducts >= 1)
      assert.ok(Array.isArray(overview.data.items))

      const upd = await request(`/api/admin/products/${seededProduct._id}/3d-config`, {
        method: 'PUT',
        cookie: adminCookie,
        body: {
          scale: 1.15,
          modelRotation: [0, 30, 0],
          animationType: 'mouse_wheel',
          dimensionStatus: 'VERIFIED'
        }
      })
      assert.equal(upd.status, 200)
      assert.equal(upd.data.product.model3d.scale, 1.15)
      assert.equal(upd.data.product.model3d.animationType, 'mouse_wheel')
    })

    it('rejects out-of-range scale and disguised non-GLB / malicious SVG uploads (400)', async () => {
      const badScale = await request(`/api/admin/products/${seededProduct._id}/3d-config`, {
        method: 'PUT',
        cookie: adminCookie,
        body: { scale: 999 }
      })
      assert.equal(badScale.status, 400)

      // Test spoofed .glb binary header via native FormData
      const fakeGlb = new FormData()
      fakeGlb.append('asset', new Blob(['NOT_A_REAL_GLTF_BINARY'], { type: 'model/gltf-binary' }), 'spoof.glb')
      const spoofRes = await fetch(`${baseUrl}/api/admin/products/${seededProduct._id}/upload-3d`, {
        method: 'POST',
        headers: { cookie: adminCookie, origin: baseUrl },
        body: fakeGlb
      })
      assert.equal(spoofRes.status, 400)

      // Test malicious SVG containing <script> tag
      const badSvg = new FormData()
      badSvg.append('asset', new Blob(['<svg><script>alert(1)</script></svg>'], { type: 'image/svg+xml' }), 'xss.svg')
      const xssRes = await fetch(`${baseUrl}/api/admin/products/${seededProduct._id}/upload-3d`, {
        method: 'POST',
        headers: { cookie: adminCookie, origin: baseUrl },
        body: badSvg
      })
      assert.equal(xssRes.status, 400)
    })
  })
})
