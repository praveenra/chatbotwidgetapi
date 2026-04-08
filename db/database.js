/**
 * MongoDB Connection Manager
 * Handles connection to MongoDB and exports models
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// ========================
// DATABASE CONNECTION
// ========================

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/chatbot-ecommerce';

export const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB connected:', MONGO_URI);
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    return false;
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    console.log('✅ MongoDB disconnected');
  } catch (error) {
    console.error('❌ Error disconnecting MongoDB:', error.message);
  }
};

// Get database instance
export const getDB = () => mongoose.connection.db;

// ========================
// SCHEMA DEFINITIONS
// ========================

// CATEGORY SCHEMA
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    description: String,
    image: String,
    slug: { type: String, unique: true },
  },
  { timestamps: true }
);

// PRODUCT SCHEMA
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: String,
    price: { type: Number, required: true },
    originalPrice: Number,
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    categoryName: String, // Denormalized for quick access
    image: String,
    images: [String],
    stock: { type: Number, default: 0 },
    sku: { type: String, unique: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviews: { type: Number, default: 0 },
    features: [String],
    specifications: mongoose.Schema.Types.Mixed,
    status: { type: String, enum: ['active', 'inactive', 'discontinued'], default: 'active' },
  },
  { timestamps: true }
);

// USER SCHEMA
const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    name: String,
    phone: String,
    addresses: [String], // Simplified: just store as strings
    preferences: {
      newsletter: { type: Boolean, default: false },
      notifications: { type: Boolean, default: true },
    },
    customerTier: { type: String, enum: ['bronze', 'silver', 'gold', 'platinum'], default: 'bronze' },
    totalSpent: { type: Number, default: 0 },
    ordersCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// ORDER SCHEMA
const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    email: String,
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        productName: String,
        quantity: Number,
        price: Number,
        total: Number,
      },
    ],
    subtotal: Number,
    tax: Number,
    shipping: Number,
    discount: Number,
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'],
      default: 'pending',
    },
    shippingAddress: {
      street: String,
      city: String,
      state: String,
      zip: String,
      country: String,
    },
    billingAddress: {
      street: String,
      city: String,
      state: String,
      zip: String,
      country: String,
    },
    paymentMethod: { type: String, enum: ['credit_card', 'debit_card', 'paypal', 'bank_transfer'] },
    paymentStatus: { type: String, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' },
    trackingNumber: String,
    notes: String,
  },
  { timestamps: true }
);

// TRACKING SCHEMA
const trackingSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    trackingNumber: { type: String, unique: true },
    carrier: String,
    status: {
      type: String,
      enum: ['pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'failed'],
      default: 'pending',
    },
    lastUpdate: String,
    estimatedDelivery: Date,
    location: String,
    events: [
      {
        timestamp: Date,
        status: String,
        location: String,
        description: String,
      },
    ],
  },
  { timestamps: true }
);

// FAQ SCHEMA (For frequently asked questions)
const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, unique: true },
    answer: { type: String, required: true },
    category: { type: String, enum: ['general', 'shipping', 'payment', 'products', 'returns', 'account', 'technical'] },
    keywords: [String], // For matching user questions
    intent: String, // lead, support, product, billing
    views: { type: Number, default: 0 },
    helpful: { type: Number, default: 0 },
    notHelpful: { type: Number, default: 0 },
    priority: { type: Number, default: 0 }, // Higher = more important
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// ========================
// MODELS
// ========================

export const Category = mongoose.model('Category', categorySchema);
export const Product = mongoose.model('Product', productSchema);
export const User = mongoose.model('User', userSchema);
export const Order = mongoose.model('Order', orderSchema);
export const Tracking = mongoose.model('Tracking', trackingSchema);
export const FAQ = mongoose.model('FAQ', faqSchema);

export default {
  connectDB,
  disconnectDB,
  getDB,
  Category,
  Product,
  User,
  Order,
  Tracking,
  FAQ,
};
