import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();

// Get products
export const getProducts = functions.https.onRequest(async (req, res) => {
  try {
    const { category, limit = 20, page = 1 } = req.query;
    
    let query = admin.firestore().collection('products')
      .where('status', '==', 'active')
      .orderBy('createdAt', 'desc');
    
    if (category) {
      query = query.where('category', '==', category);
    }
    
    const snapshot = await query.limit(Number(limit)).get();
    const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search products
export const searchProducts = functions.https.onRequest(async (req, res) => {
  try {
    const { q, category, minPrice, maxPrice } = req.query;
    
    let query = admin.firestore().collection('products')
      .where('status', '==', 'active');
    
    if (category) {
      query = query.where('category', '==', category);
    }
    
    const snapshot = await query.get();
    let products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Filter by search query
    if (q) {
      products = products.filter(product => 
        product.title.toLowerCase().includes(q.toString().toLowerCase()) ||
        product.description.toLowerCase().includes(q.toString().toLowerCase())
      );
    }
    
    // Filter by price range
    if (minPrice) {
      products = products.filter(product => product.price >= Number(minPrice));
    }
    if (maxPrice) {
      products = products.filter(product => product.price <= Number(maxPrice));
    }
    
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create product
export const createProduct = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }
  
  try {
    const productData = {
      ...data,
      sellerId: context.auth.uid,
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };
    
    const docRef = await admin.firestore().collection('products').add(productData);
    return { success: true, productId: docRef.id };
  } catch (error) {
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// Send chat message
export const sendMessage = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }
  
  try {
    const { chatId, message, type = 'text' } = data;
    
    const messageData = {
      senderId: context.auth.uid,
      type,
      content: message,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      read: false
    };
    
    // Add message to chat
    await admin.firestore()
      .collection('chats')
      .doc(chatId)
      .collection('messages')
      .add(messageData);
    
    // Update chat last message
    await admin.firestore()
      .collection('chats')
      .doc(chatId)
      .update({
        lastMessage: message.text || 'ส่งข้อความ',
        lastActivity: admin.firestore.FieldValue.serverTimestamp()
      });
    
    return { success: true };
  } catch (error) {
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// Add to favorites
export const addToFavorites = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }
  
  try {
    const { productId } = data;
    
    await admin.firestore().collection('favorites').add({
      userId: context.auth.uid,
      productId,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    return { success: true };
  } catch (error) {
    throw new functions.https.HttpsError('internal', error.message);
  }
});