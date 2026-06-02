require('dotenv').config();
const express = require('express');
const { ObjectId } = require('mongodb');
const { connect, getDb, close } = require('./db');

const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    message: 'API is running',
    status: 'ok',
  });
});

const PORT = process.env.PORT || 5000;
function toObjectId(id) {
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}

async function start() {
  await connect();
  console.log('Connecté à MongoDB avec succès.');

  app.listen(PORT, () => {
    console.log(`Le serveur écoute sur le port ${PORT}`);
  });
}

async function shutdown(signal) {
  try {
    console.log(`Arrêt demandé (${signal}). Fermeture des connexions...`);
    await close();
  } finally {
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

app.get('/api/products', async (req, res) => {
  try {
    const db = getDb();
    const products = await db.collection('products').find({}).toArray();
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID invalide' });

    const db = getDb();
    const product = await db.collection('products').findOne({ _id: id });
    if (!product) {
      return res.status(404).json({ message: 'Produit non trouvé' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { nom, prix, description, categorie } = req.body;
    if (!nom || prix === undefined || prix === null || !categorie) {
      return res.status(400).json({ message: 'Champs requis: nom, prix, categorie' });
    }

    const db = getDb();
    const doc = { nom, prix, description, categorie };
    const result = await db.collection('products').insertOne(doc);
    res.status(201).json({ ...doc, _id: result.insertedId });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const { nom, prix, description, categorie } = req.body;
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID invalide' });

    const updates = {};
    if (nom !== undefined) updates.nom = nom;
    if (prix !== undefined) updates.prix = prix;
    if (description !== undefined) updates.description = description;
    if (categorie !== undefined) updates.categorie = categorie;

    const db = getDb();
    const result = await db.collection('products').updateOne({ _id: id }, { $set: updates });
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'Produit non trouvé' });
    }
    const updatedProduct = await db.collection('products').findOne({ _id: id });
    res.json(updatedProduct);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID invalide' });

    const db = getDb();
    const result = await db.collection('products').deleteOne({ _id: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Produit non trouvé' });
    }
    res.json({ message: 'Produit supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/users', async (req, res) => {
  try {
    const db = getDb();
    const users = await db.collection('users').find({}).toArray();
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID invalide' });

    const db = getDb();
    const user = await db.collection('users').findOne({ _id: id });
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { nom, prenom, email, mot_de_passe } = req.body;
    if (!nom || !prenom || !email || !mot_de_passe) {
      return res.status(400).json({ message: 'Champs requis: nom, prenom, email, mot_de_passe' });
    }

    const db = getDb();
    const doc = { nom, prenom, email, mot_de_passe };
    const result = await db.collection('users').insertOne(doc);
    res.status(201).json({ ...doc, _id: result.insertedId });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(400).json({ message: 'Email déjà utilisé' });
    }
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const { nom, prenom, email, mot_de_passe } = req.body;
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID invalide' });

    const updates = {};
    if (nom !== undefined) updates.nom = nom;
    if (prenom !== undefined) updates.prenom = prenom;
    if (email !== undefined) updates.email = email;
    if (mot_de_passe !== undefined) updates.mot_de_passe = mot_de_passe;

    const db = getDb();
    const result = await db.collection('users').updateOne({ _id: id }, { $set: updates });
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    const updatedUser = await db.collection('users').findOne({ _id: id });
    res.json(updatedUser);
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(400).json({ message: 'Email déjà utilisé' });
    }
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID invalide' });

    const db = getDb();
    const result = await db.collection('users').deleteOne({ _id: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    res.json({ message: 'Utilisateur supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    const db = getDb();
    const orders = await db
      .collection('orders')
      .aggregate([
        { $lookup: { from: 'users', localField: 'id_utilisateur', foreignField: '_id', as: 'utilisateur' } },
        { $lookup: { from: 'products', localField: 'id_produit', foreignField: '_id', as: 'produit' } },
        { $unwind: { path: '$utilisateur', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$produit', preserveNullAndEmptyArrays: true } },
      ])
      .toArray();
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/orders/:id', async (req, res) => {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID invalide' });

    const db = getDb();
    const orders = await db
      .collection('orders')
      .aggregate([
        { $match: { _id: id } },
        { $lookup: { from: 'users', localField: 'id_utilisateur', foreignField: '_id', as: 'utilisateur' } },
        { $lookup: { from: 'products', localField: 'id_produit', foreignField: '_id', as: 'produit' } },
        { $unwind: { path: '$utilisateur', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$produit', preserveNullAndEmptyArrays: true } },
      ])
      .toArray();
    const order = orders[0];
    if (!order) {
      return res.status(404).json({ message: 'Commande non trouvée' });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const { id_utilisateur, id_produit, quantite, statut, date } = req.body;
    const userId = toObjectId(id_utilisateur);
    const productId = toObjectId(id_produit);
    if (!userId) return res.status(400).json({ message: 'Utilisateur invalide ou non existant' });
    if (!productId) return res.status(400).json({ message: 'Produit invalide ou non existant' });

    const db = getDb();
    const userExists = await db.collection('users').findOne({ _id: userId }, { projection: { _id: 1 } });
    if (!userExists) return res.status(400).json({ message: 'Utilisateur invalide ou non existant' });

    const productExists = await db.collection('products').findOne({ _id: productId }, { projection: { _id: 1 } });
    if (!productExists) return res.status(400).json({ message: 'Produit invalide ou non existant' });

    const doc = {
      id_utilisateur: userId,
      id_produit: productId,
      quantite: quantite ?? 1,
      statut: statut ?? 'En attente',
      date: date ? new Date(date) : new Date(),
    };
    const result = await db.collection('orders').insertOne(doc);
    res.status(201).json({ ...doc, _id: result.insertedId });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/orders/:id', async (req, res) => {
  try {
    const { id_utilisateur, id_produit, quantite, statut, date } = req.body;
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID invalide' });

    const db = getDb();
    const updates = {};

    if (id_utilisateur !== undefined) {
      const userId = toObjectId(id_utilisateur);
      if (!userId) return res.status(400).json({ message: 'Utilisateur invalide ou non existant' });
      const userExists = await db.collection('users').findOne({ _id: userId }, { projection: { _id: 1 } });
      if (!userExists) return res.status(400).json({ message: 'Utilisateur invalide ou non existant' });
      updates.id_utilisateur = userId;
    }

    if (id_produit !== undefined) {
      const productId = toObjectId(id_produit);
      if (!productId) return res.status(400).json({ message: 'Produit invalide ou non existant' });
      const productExists = await db.collection('products').findOne({ _id: productId }, { projection: { _id: 1 } });
      if (!productExists) return res.status(400).json({ message: 'Produit invalide ou non existant' });
      updates.id_produit = productId;
    }

    if (quantite !== undefined) updates.quantite = quantite;
    if (statut !== undefined) updates.statut = statut;
    if (date !== undefined) updates.date = new Date(date);

    const result = await db.collection('orders').updateOne({ _id: id }, { $set: updates });
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'Commande non trouvée' });
    }
    const updatedOrder = await db.collection('orders').findOne({ _id: id });
    res.json(updatedOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/orders/:id', async (req, res) => {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID invalide' });

    const db = getDb();
    const result = await db.collection('orders').deleteOne({ _id: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Commande non trouvée' });
    }
    res.json({ message: 'Commande supprimée avec succès' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

start().catch((err) => {
  console.error('Erreur fatale au démarrage:', err);
  process.exit(1);
});
