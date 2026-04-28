# MerciCRM — Backend API

> Node.js + Express + Supabase (PostgreSQL) + JWT

---

## Stack

| Couche       | Tech                        |
|--------------|-----------------------------|
| Runtime      | Node.js 18+                 |
| Framework    | Express 4                   |
| Base de données | Supabase (PostgreSQL)    |
| Auth         | JWT (access + refresh token)|
| Sécurité     | Helmet, CORS, Rate limiting |
| Validation   | express-validator           |

---

## Installation

```bash
# 1. Cloner et installer les dépendances
cd crm-backend
npm install

# 2. Configurer les variables d'environnement
cp .env.example .env
# → Renseigner SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, JWT_SECRET

# 3. Créer le schéma Supabase
# → Copier le contenu de src/db/schema.sql dans l'éditeur SQL Supabase et exécuter

# 4. Lancer en développement
npm run dev

# 5. Lancer en production
npm start
```

---

## Structure des fichiers

```
src/
├── index.js                     # Point d'entrée Express
├── db/
│   ├── supabase.js              # Client Supabase singleton
│   └── schema.sql               # Schéma PostgreSQL complet
├── middleware/
│   ├── auth.js                  # authenticate + requireRole
│   ├── validate.js              # Wrapper express-validator
│   └── errorHandler.js          # Handler global + 404
├── controllers/
│   ├── authController.js        # register/login/refresh/logout/me
│   ├── crudFactory.js           # Factory CRUD générique
│   └── resourceControllers.js  # leads/clients/deals/transactions/products/activities
└── routes/
    └── index.js                 # Toutes les routes
```

---

## Routes API

### Auth
| Méthode | Route              | Auth | Description                   |
|---------|--------------------|------|-------------------------------|
| POST    | /api/auth/register | —    | Créer un compte                |
| POST    | /api/auth/login    | —    | Connexion → tokens             |
| POST    | /api/auth/refresh  | —    | Renouveler l'access token      |
| POST    | /api/auth/logout   | —    | Révoquer le refresh token      |
| GET     | /api/auth/me       | ✓    | Profil utilisateur courant     |
| PATCH   | /api/auth/me       | ✓    | Modifier le profil             |
| PATCH   | /api/auth/password | ✓    | Changer le mot de passe        |

### Dashboard
| Méthode | Route                  | Description           |
|---------|------------------------|-----------------------|
| GET     | /api/dashboard/stats   | KPIs + activités récentes |

### Ressources (CRUD complet)

Toutes ces routes supportent :
- `?page=1&limit=20` — pagination
- `?search=terme` — recherche texte
- `?sort=created_at&order=desc` — tri
- Filtres spécifiques par ressource

| Ressource     | Base URL          | Filtres disponibles         |
|---------------|-------------------|-----------------------------|
| Leads         | /api/leads        | `?status=Chaud&source=LinkedIn` |
| Clients       | /api/clients      | `?status=Actif`             |
| Deals         | /api/deals        | `?stage=Qualifié`           |
| Transactions  | /api/transactions | `?status=Gagné`             |
| Produits      | /api/products     | `?category=Service`         |
| Activités     | /api/activities   | `?type=Appel&status=Planifié` |

### Actions spéciales
| Méthode | Route                      | Description                          |
|---------|----------------------------|--------------------------------------|
| POST    | /api/leads/:id/convert     | Convertir un lead en client          |
| PATCH   | /api/deals/:id/move        | Déplacer dans le pipeline (kanban)   |

---

## Exemples de requêtes

### Inscription
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "jean@boutique.fr",
  "password": "motdepasse123",
  "full_name": "Jean Dupont"
}
```

### Créer un lead
```http
POST /api/leads
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "full_name": "Sophie Martin",
  "company": "Boutique Élégance",
  "email": "s.martin@elegance.fr",
  "status": "Chaud",
  "source": "Site web"
}
```

### Déplacer un deal dans le pipeline
```http
PATCH /api/deals/uuid-du-deal/move
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "stage": "Proposition",
  "position": 0
}
```

---

## Intégration n8n

### Webhook : Email nouveau lead
Créer un workflow n8n avec :
1. **Trigger** : Webhook (POST)
2. **Action** : Envoyer email via Gmail/SMTP

Dans votre frontend, après création d'un lead :
```js
await fetch('https://votre-n8n.app/webhook/new-lead', {
  method: 'POST',
  body: JSON.stringify(lead)
})
```

### Rappel client inactif (planifié)
1. **Trigger** : Schedule (chaque jour à 8h)
2. **Action** : GET /api/clients?status=Actif
3. **Filtre** : last_contact_at < NOW() - 30 jours
4. **Action** : Envoyer email de rappel

### Export Google Sheets (planifié)
1. **Trigger** : Schedule (chaque nuit à 2h)
2. **Action** : GET /api/transactions?status=Gagné
3. **Action** : Google Sheets → Append rows

---

## Déploiement

### Railway / Render (recommandé)
```bash
# Variables d'env à configurer dans le dashboard :
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
JWT_SECRET=...
ALLOWED_ORIGINS=https://votre-frontend.vercel.app
NODE_ENV=production
```

### Variables d'environnement requises
| Variable                  | Description                              |
|---------------------------|------------------------------------------|
| SUPABASE_URL              | URL de votre projet Supabase             |
| SUPABASE_SERVICE_ROLE_KEY | Clé service role (Settings > API)        |
| JWT_SECRET                | Chaîne secrète longue et aléatoire       |
| JWT_EXPIRES_IN            | Durée validité access token (ex: `7d`)   |
| ALLOWED_ORIGINS           | URLs frontend autorisées (séparées par ,)|
