/**
 * Sample Data Generator for MongoDB
 * Run this once to populate the database with sample data
 * 
 * Usage: node sampleData.js
 */

import mongoose from 'mongoose';
import { Category, Product, User, Order, Tracking, FAQ, connectDB } from './database.js';
import dotenv from 'dotenv';

dotenv.config();

// ========================
// SAMPLE DATA
// ========================

const sampleCategories = [
  {
    name: 'Electronics',
    description: 'Latest electronic devices and gadgets',
    slug: 'electronics',
    image: 'https://via.placeholder.com/300x200?text=Electronics',
  },
  {
    name: 'Clothing',
    description: 'Fashion and apparel for all seasons',
    slug: 'clothing',
    image: 'https://via.placeholder.com/300x200?text=Clothing',
  },
  {
    name: 'Home & Garden',
    description: 'Everything for your home and garden',
    slug: 'home-garden',
    image: 'https://via.placeholder.com/300x200?text=Home+Garden',
  },
  {
    name: 'Sports & Outdoors',
    description: 'Sports equipment and outdoor gear',
    slug: 'sports-outdoors',
    image: 'https://via.placeholder.com/300x200?text=Sports',
  },
];

const sampleProducts = [
  // Electronics
  {
    name: 'Wireless Bluetooth Headphones',
    description: 'High-quality wireless headphones with 30-hour battery life',
    price: 79.99,
    originalPrice: 99.99,
    categoryName: 'Electronics',
    image: 'https://via.placeholder.com/300x200?text=Headphones',
    stock: 50,
    sku: 'ELEC-001',
    rating: 4.5,
    reviews: 234,
    features: ['Wireless', 'Bluetooth 5.0', '30-hour battery', 'Active noise cancellation'],
    specifications: {
      color: 'Black',
      weight: '250g',
      frequency: '20Hz-20kHz',
    },
    status: 'active',
  },
  {
    name: 'USB-C Fast Charger',
    description: 'Universal fast charger for all USB-C devices',
    price: 24.99,
    originalPrice: 39.99,
    categoryName: 'Electronics',
    image: 'https://via.placeholder.com/300x200?text=Charger',
    stock: 120,
    sku: 'ELEC-002',
    rating: 4.8,
    reviews: 512,
    features: ['65W output', 'Fast charging', 'Dual port', 'Compact'],
    status: 'active',
  },
  {
    name: 'Smart Watch Pro',
    description: 'Advanced smartwatch with fitness tracking and health monitoring',
    price: 199.99,
    originalPrice: 249.99,
    categoryName: 'Electronics',
    image: 'https://via.placeholder.com/300x200?text=Smartwatch',
    stock: 30,
    sku: 'ELEC-003',
    rating: 4.6,
    reviews: 189,
    features: ['AMOLED display', 'Heart rate monitor', 'GPS', '14-day battery'],
    status: 'active',
  },

  // Clothing
  {
    name: 'Premium Cotton T-Shirt',
    description: 'Comfortable 100% cotton t-shirt available in multiple colors',
    price: 19.99,
    originalPrice: 29.99,
    categoryName: 'Clothing',
    image: 'https://via.placeholder.com/300x200?text=T-Shirt',
    stock: 200,
    sku: 'CLTH-001',
    rating: 4.3,
    reviews: 428,
    features: ['100% cotton', 'Breathable', 'Machine washable', 'Available in S-XXL'],
    status: 'active',
  },
  {
    name: 'Running Shoes',
    description: 'Professional running shoes with gel cushioning',
    price: 89.99,
    originalPrice: 129.99,
    categoryName: 'Clothing',
    image: 'https://via.placeholder.com/300x200?text=Shoes',
    stock: 75,
    sku: 'CLTH-002',
    rating: 4.7,
    reviews: 356,
    features: ['Gel cushioning', 'Lightweight', 'Breathable mesh', 'Shock absorbing'],
    status: 'active',
  },

  // Home & Garden
  {
    name: 'LED Desk Lamp',
    description: 'Adjustable LED lamp with USB charging port',
    price: 34.99,
    originalPrice: 49.99,
    categoryName: 'Home & Garden',
    image: 'https://via.placeholder.com/300x200?text=Lamp',
    stock: 60,
    sku: 'HOME-001',
    rating: 4.4,
    reviews: 267,
    features: ['Dimmable', 'USB charging', 'Touch control', 'Memory function'],
    status: 'active',
  },

  // Sports & Outdoors
  {
    name: 'Yoga Mat Premium',
    description: 'Non-slip yoga mat with carrying strap',
    price: 29.99,
    originalPrice: 44.99,
    categoryName: 'Sports & Outdoors',
    image: 'https://via.placeholder.com/300x200?text=Yoga',
    stock: 100,
    sku: 'SPORT-001',
    rating: 4.6,
    reviews: 489,
    features: ['Non-slip', 'ECO-friendly TPE', '6mm thickness', 'Carrying strap'],
    status: 'active',
  },
];

const sampleUsers = [
  {
    email: 'john.doe@example.com',
    name: 'John Doe',
    phone: '+1-555-0101',
    customerTier: 'gold',
    totalSpent: 2500,
    ordersCount: 15,
    addresses: ['123 Main St, New York, NY 10001, USA'],
  },
  {
    email: 'jane.smith@example.com',
    name: 'Jane Smith',
    phone: '+1-555-0102',
    customerTier: 'silver',
    totalSpent: 1200,
    ordersCount: 8,
    addresses: ['456 Oak Ave, Los Angeles, CA 90001, USA'],
  },
  {
    email: 'bob.wilson@example.com',
    name: 'Bob Wilson',
    phone: '+1-555-0103',
    customerTier: 'bronze',
    totalSpent: 350,
    ordersCount: 2,
    addresses: ['789 Pine Rd, Chicago, IL 60601, USA'],
  },
];

const sampleFAQs = [
  // General
  {
    question: 'What are your business hours?',
    answer: 'We are available 24/7 online. Customer support is available Monday-Friday, 9 AM - 6 PM EST.',
    category: 'general',
    keywords: ['hours', 'business hours', 'open', 'closed', 'available'],
    intent: 'support',
    priority: 5,
    active: true,
  },
  {
    question: 'How do I create an account?',
    answer: 'Click on "Sign Up" at the top of the page, enter your email and password, and follow the verification steps.',
    category: 'account',
    keywords: ['account', 'sign up', 'register', 'create account'],
    intent: 'product',
    priority: 8,
    active: true,
  },

  // Products
  {
    question: 'Are your products authentic?',
    answer: 'Yes, all our products are 100% authentic and sourced directly from manufacturers. We guarantee authenticity or full refund.',
    category: 'products',
    keywords: ['authentic', 'genuine', 'fake', 'real', 'original'],
    intent: 'product',
    priority: 7,
    active: true,
  },
  {
    question: 'Do you have a warranty?',
    answer: 'Most products come with 1-year manufacturer warranty. Check product details for specific warranty information.',
    category: 'products',
    keywords: ['warranty', 'guarantee', 'insurance', 'coverage', 'protection'],
    intent: 'product',
    priority: 6,
    active: true,
  },

  // Shipping
  {
    question: 'How much does shipping cost?',
    answer: 'Shipping costs vary by location and product. Order over $50 qualify for free standard shipping.',
    category: 'shipping',
    keywords: ['shipping', 'delivery', 'cost', 'free shipping', 'freight'],
    intent: 'support',
    priority: 9,
    active: true,
  },
  {
    question: 'How long does delivery take?',
    answer: 'Standard shipping takes 5-7 business days. Express shipping takes 2-3 business days. Orders are processed within 24 hours.',
    category: 'shipping',
    keywords: ['delivery time', 'how long', 'days', 'shipping time', 'tracking'],
    intent: 'support',
    priority: 9,
    active: true,
  },
  {
    question: 'Can I track my order?',
    answer: 'Yes! After shipment, you\'ll receive a tracking number via email. You can track in real-time on our website.',
    category: 'shipping',
    keywords: ['track', 'tracking', 'where is my order', 'order status', 'location'],
    intent: 'product',
    priority: 8,
    active: true,
  },

  // Payment
  {
    question: 'What payment methods do you accept?',
    answer: 'We accept credit cards, debit cards, PayPal, and bank transfers. All payments are securely processed.',
    category: 'payment',
    keywords: ['payment', 'pay', 'accept', 'credit card', 'methods', 'how to pay'],
    intent: 'billing',
    priority: 8,
    active: true,
  },
  {
    question: 'Is my payment secure?',
    answer: 'Yes, we use 256-bit SSL encryption and PCI-DSS compliance. Your payment information is completely secure.',
    category: 'payment',
    keywords: ['secure', 'security', 'safe', 'encryption', 'fraud', 'protection'],
    intent: 'billing',
    priority: 9,
    active: true,
  },

  // Returns & Refunds
  {
    question: 'What is your return policy?',
    answer: 'We offer 30-day returns for most items in original condition. Electronics and custom items have different policies.',
    category: 'returns',
    keywords: ['return', 'refund', 'exchange', 'back', '30 day'],
    intent: 'billing',
    priority: 9,
    active: true,
  },
  {
    question: 'How do I request a refund?',
    answer: 'Log into your account, go to Orders, select the item, and click "Return Item". Follow the instructions to request a refund.',
    category: 'returns',
    keywords: ['refund', 'money back', 'return', 'request refund'],
    intent: 'billing',
    priority: 9,
    active: true,
  },
];

// ========================
// INSERTION FUNCTION
// ========================

async function insertSampleData() {
  try {
    await connectDB();

    console.log('🗑️  Clearing existing data...');
    await Category.deleteMany({});
    await Product.deleteMany({});
    await User.deleteMany({});
    await Order.deleteMany({});
    await Tracking.deleteMany({});
    await FAQ.deleteMany({});

    console.log('📥 Inserting sample categories...');
    const categories = await Category.insertMany(sampleCategories);
    console.log(`✅ Inserted ${categories.length} categories`);

    console.log('📥 Inserting sample products...');
    const productsWithCategoryId = sampleProducts.map(product => {
      const category = categories.find(c => c.name === product.categoryName);
      return { ...product, category: category._id };
    });
    const products = await Product.insertMany(productsWithCategoryId);
    console.log(`✅ Inserted ${products.length} products`);

    console.log('📥 Inserting sample users...');
    const users = await User.insertMany(sampleUsers);
    console.log(`✅ Inserted ${users.length} users`);

    console.log('📥 Inserting sample FAQs...');
    const faqs = await FAQ.insertMany(sampleFAQs);
    console.log(`✅ Inserted ${faqs.length} FAQs`);

    // Create sample order
    console.log('📥 Inserting sample order...');
    const orderNumber = `ORD-${Date.now()}`;
    const order = await Order.create({
      orderNumber: orderNumber,
      user: users[0]._id,
      email: users[0].email,
      items: [
        {
          product: products[0]._id,
          productName: products[0].name,
          quantity: 1,
          price: products[0].price,
          total: products[0].price,
        },
      ],
      subtotal: products[0].price,
      tax: products[0].price * 0.1,
      shipping: 10,
      discount: 0,
      total: products[0].price * 1.1 + 10,
      status: 'shipped',
      shippingAddress: {
        street: '123 Main St',
        city: 'New York',
        state: 'NY',
        zip: '10001',
        country: 'USA',
      },
      paymentMethod: 'credit_card',
      paymentStatus: 'completed',
      trackingNumber: `TRACK-${Date.now()}`,
    });
    console.log(`✅ Inserted order: ${order.orderNumber}`);

    // Create tracking
    console.log('📥 Inserting sample tracking...');
    const tracking = await Tracking.create({
      order: order._id,
      trackingNumber: order.trackingNumber,
      carrier: 'FedEx',
      status: 'in_transit',
      lastUpdate: 'Package in transit',
      estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      location: 'Memphis, TN',
      events: [
        {
          timestamp: new Date(),
          status: 'picked_up',
          location: 'Warehouse',
          description: 'Package picked up',
        },
        {
          timestamp: new Date(Date.now() + 12 * 60 * 60 * 1000),
          status: 'in_transit',
          location: 'Memphis, TN',
          description: 'Package in transit',
        },
      ],
    });
    console.log(`✅ Inserted tracking: ${tracking.trackingNumber}`);

    console.log('\n✨ All sample data inserted successfully!');
    console.log('\n📊 Summary:');
    console.log(`  - Categories: ${categories.length}`);
    console.log(`  - Products: ${products.length}`);
    console.log(`  - Users: ${users.length}`);
    console.log(`  - Orders: 1`);
    console.log(`  - Tracking: 1`);
    console.log(`  - FAQs: ${faqs.length}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error inserting sample data:', error);
    process.exit(1);
  }
}

// Run insertion
insertSampleData();
