/**
 * Database Utility Functions
 * Helper functions for querying MongoDB data
 */

import { Product, Category, User, Order, Tracking, FAQ } from './database.js';

// ========================
// PRODUCT QUERIES
// ========================

export async function getProductsByCategory(categoryName) {
  try {
    const category = await Category.findOne({ name: categoryName });
    if (!category) return [];
    return await Product.find({ category: category._id, status: 'active' }).limit(10);
  } catch (error) {
    console.error('Error getting products by category:', error);
    return [];
  }
}

export async function searchProducts(query) {
  try {
    return await Product.find({
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { categoryName: { $regex: query, $options: 'i' } },
      ],
      status: 'active',
    }).limit(5);
  } catch (error) {
    console.error('Error searching products:', error);
    return [];
  }
}

export async function getProductDetails(productId) {
  try {
    return await Product.findById(productId).populate('category');
  } catch (error) {
    console.error('Error getting product details:', error);
    return null;
  }
}

export async function getProductsByPrice(minPrice, maxPrice) {
  try {
    return await Product.find({
      price: { $gte: minPrice, $lte: maxPrice },
      status: 'active',
    }).limit(10);
  } catch (error) {
    console.error('Error getting products by price:', error);
    return [];
  }
}

export async function getTopRatedProducts(limit = 5) {
  try {
    return await Product.find({ status: 'active' })
      .sort({ rating: -1 })
      .limit(limit);
  } catch (error) {
    console.error('Error getting top-rated products:', error);
    return [];
  }
}

// ========================
// CATEGORY QUERIES
// ========================

export async function getAllCategories() {
  try {
    return await Category.find({});
  } catch (error) {
    console.error('Error getting categories:', error);
    return [];
  }
}

// ========================
// ORDER QUERIES
// ========================

export async function getOrderByNumber(orderNumber) {
  try {
    return await Order.findOne({ orderNumber }).populate('items.product');
  } catch (error) {
    console.error('Error getting order:', error);
    return null;
  }
}

export async function getOrdersByUser(userId) {
  try {
    return await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(10);
  } catch (error) {
    console.error('Error getting user orders:', error);
    return [];
  }
}

export async function getOrdersByEmail(email) {
  try {
    return await Order.find({ email }).sort({ createdAt: -1 }).limit(10);
  } catch (error) {
    console.error('Error getting orders by email:', error);
    return [];
  }
}

export async function updateOrderStatus(orderId, newStatus) {
  try {
    return await Order.findByIdAndUpdate(
      orderId,
      { status: newStatus },
      { new: true }
    );
  } catch (error) {
    console.error('Error updating order status:', error);
    return null;
  }
}

// ========================
// TRACKING QUERIES
// ========================

export async function getTrackingByNumber(trackingNumber) {
  try {
    return await Tracking.findOne({ trackingNumber }).populate('order');
  } catch (error) {
    console.error('Error getting tracking:', error);
    return null;
  }
}

export async function getTrackingByOrder(orderId) {
  try {
    return await Tracking.findOne({ order: orderId });
  } catch (error) {
    console.error('Error getting tracking by order:', error);
    return null;
  }
}

// ========================
// USER QUERIES
// ========================

export async function getUserByEmail(email) {
  try {
    return await User.findOne({ email });
  } catch (error) {
    console.error('Error getting user:', error);
    return null;
  }
}

export async function createOrUpdateUser(email, userData) {
  try {
    return await User.findOneAndUpdate(
      { email },
      userData,
      { upsert: true, new: true }
    );
  } catch (error) {
    console.error('Error creating/updating user:', error);
    return null;
  }
}

// ========================
// FAQ QUERIES & MATCHING
// ========================

/**
 * Find FAQ by matching user question with keywords
 * Uses fuzzy matching for better results
 */
export async function findFAQByQuestion(userQuestion) {
  try {
    // Clean punctuation and split into keywords
    const keywords = userQuestion
      .toLowerCase()
      .replace(/[?,!.;:]/g, '')
      .split(' ')
      .filter(k => k.length > 0);

    const userQuestionLower = userQuestion.toLowerCase();

    // First try: exact FAQ match
    const exactMatch = await FAQ.findOne({
      question: { $regex: userQuestion, $options: 'i' },
      active: true,
    });

    if (exactMatch) {
      await FAQ.updateOne({ _id: exactMatch._id }, { $inc: { views: 1 } });
      return exactMatch;
    }

    // Second try: keyword matching (including phrase keywords)
    const faqsWithKeywords = await FAQ.find({ active: true });
    const keywordMatches = faqsWithKeywords.filter((faq) => {
      // Check if any keyword (word or phrase) is in the user question
      return faq.keywords.some((keyword) => {
        // Check for exact word match
        if (keywords.includes(keyword.toLowerCase())) return true;
        // Check for phrase match (substring)
        if (userQuestionLower.includes(keyword.toLowerCase())) return true;
        return false;
      });
    });

    // Sort by priority and views
    keywordMatches.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return b.views - a.views;
    });

    if (keywordMatches.length > 0) {
      await FAQ.updateOne(
        { _id: keywordMatches[0]._id },
        { $inc: { views: 1 } }
      );
      return keywordMatches[0];
    }

    // Third try: regex search in question and answer
    const regexMatch = await FAQ.findOne({
      $or: [
        { question: { $regex: userQuestion, $options: 'i' } },
        { answer: { $regex: userQuestion, $options: 'i' } },
      ],
      active: true,
    }).sort({ priority: -1 });

    if (regexMatch) {
      await FAQ.updateOne({ _id: regexMatch._id }, { $inc: { views: 1 } });
      return regexMatch;
    }

    return null;
  } catch (error) {
    console.error('Error finding FAQ:', error);
    return null;
  }
}

/**
 * Get FAQs by category
 */
export async function getFAQsByCategory(category) {
  try {
    return await FAQ.find({ category, active: true })
      .sort({ priority: -1, views: -1 })
      .limit(10);
  } catch (error) {
    console.error('Error getting FAQs by category:', error);
    return [];
  }
}

/**
 * Get FAQs by intent (for specific agents)
 */
export async function getFAQsByIntent(intent) {
  try {
    return await FAQ.find({ intent, active: true })
      .sort({ priority: -1, helpful: -1 })
      .limit(10);
  } catch (error) {
    console.error('Error getting FAQs by intent:', error);
    return [];
  }
}

/**
 * Get most useful FAQs
 */
export async function getMostUsefulFAQs(limit = 5) {
  try {
    return await FAQ.find({ active: true })
      .sort({ helpful: -1, views: -1 })
      .limit(limit);
  } catch (error) {
    console.error('Error getting useful FAQs:', error);
    return [];
  }
}

/**
 * Create new FAQ
 */
export async function createFAQ(faqData) {
  try {
    const faq = new FAQ(faqData);
    return await faq.save();
  } catch (error) {
    console.error('Error creating FAQ:', error);
    return null;
  }
}

/**
 * Mark FAQ as helpful/not helpful
 */
export async function markFAQHelpful(faqId, isHelpful = true) {
  try {
    const updateField = isHelpful ? 'helpful' : 'notHelpful';
    return await FAQ.updateOne(
      { _id: faqId },
      { $inc: { [updateField]: 1 } }
    );
  } catch (error) {
    console.error('Error marking FAQ:', error);
    return null;
  }
}

// ========================
// SMART CONTEXT BUILDER
// ========================

/**
 * Build context for agents from database
 * Extracts relevant information based on user intent
 */
export async function buildAgentContext(userMessage, intent, userEmail = null) {
  const context = {
    message: userMessage,
    intent: intent,
    data: {},
  };

  try {
    // Try to find matching FAQ first
    const faq = await findFAQByQuestion(userMessage);
    if (faq) {
      context.data.faq = faq;
      context.data.hasFAQ = true;
    }

    // Based on intent, fetch relevant data
    switch (intent) {
      case 'lead':
        // Get top products and categories
        context.data.topProducts = await getTopRatedProducts(3);
        context.data.categories = await getAllCategories();
        break;

      case 'support':
        // Get recent FAQs and support-related data
        context.data.supportFAQs = await getFAQsByIntent('support');
        if (userEmail) {
          context.data.userOrders = await getOrdersByEmail(userEmail);
        }
        break;

      case 'product':
        // Search for products mentioned in message
        const searchTerms = userMessage.toLowerCase().match(/\b\w{4,}\b/g) || [];
        context.data.searchResults = await searchProducts(searchTerms[0] || '');
        context.data.productFAQs = await getFAQsByIntent('product');
        break;

      case 'billing':
        // Get order and tracking information
        if (userEmail) {
          context.data.userOrders = await getOrdersByEmail(userEmail);
          context.data.recentOrder = (await getOrdersByEmail(userEmail))[0];
          if (context.data.recentOrder) {
            context.data.tracking = await getTrackingByOrder(
              context.data.recentOrder._id
            );
          }
        }
        context.data.billingFAQs = await getFAQsByIntent('billing');
        break;
    }

    return context;
  } catch (error) {
    console.error('Error building agent context:', error);
    return context;
  }
}

export default {
  // Products
  getProductsByCategory,
  searchProducts,
  getProductDetails,
  getProductsByPrice,
  getTopRatedProducts,

  // Categories
  getAllCategories,

  // Orders
  getOrderByNumber,
  getOrdersByUser,
  getOrdersByEmail,
  updateOrderStatus,

  // Tracking
  getTrackingByNumber,
  getTrackingByOrder,

  // Users
  getUserByEmail,
  createOrUpdateUser,

  // FAQ
  findFAQByQuestion,
  getFAQsByCategory,
  getFAQsByIntent,
  getMostUsefulFAQs,
  createFAQ,
  markFAQHelpful,

  // Context
  buildAgentContext,
};
