const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();

// Middleware
app.use(express.json());
app.use(cors({
  origin: 'http://localhost:3001', 
  credentials: true
}));

// Connect to MongoDB
mongoose.connect('mongodb://order-mongo:27017/orderdb', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB (order-db)'))
.catch(err => console.error('MongoDB connection error:', err));

// Order schema
const orderSchema = new mongoose.Schema({
  userId: String,
  item: String,
  quantity: Number
});

const Order = mongoose.model('Order', orderSchema);

// JWT middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, 'secretkey', (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}

// Create multiple orders
app.post('/order', authenticateToken, async (req, res) => {
  const { orders } = req.body;
  if (!Array.isArray(orders) || orders.length === 0) {
    return res.status(400).json({ error: 'No orders provided' });
  }

  const savedOrders = [];
  for (const o of orders) {
    const order = new Order({
      userId: req.user.id,
      item: o.item,
      quantity: o.quantity
    });
    await order.save();
    savedOrders.push(order);
  }
  res.json(savedOrders);
});

// Get user orders
app.get('/orders', authenticateToken, async (req, res) => {
  const orders = await Order.find({ userId: req.user.id });
  res.json(orders);
});

// Port
const PORT = 3002;
app.listen(PORT, () => console.log(`Order service running on port ${PORT}`));
