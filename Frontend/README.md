# MerciCRM — Frontend

> React 18 + Vite + TypeScript + Tailwind CSS + shadcn/ui + React Query

---

## Stack

| Couche        | Tech                              |
|---------------|-----------------------------------|
| Framework     | React 18 + TypeScript             |
| Build         | Vite 5                            |
| Styles        | Tailwind CSS + shadcn/ui (Radix)  |
| Data fetching | TanStack React Query v5           |
| Forms         | React Hook Form + Zod             |
| Drag & Drop   | @dnd-kit                          |
| Charts        | Recharts                          |
| Routing       | React Router v6                   |
| HTTP          | Axios (avec refresh token auto)   |

---

## Installation

```bash
cd crm-frontend
npm install

# Configurer le proxy vers votre backend local
# (déjà configuré dans vite.config.ts → /api → localhost:3000)

npm run dev
# → http://localhost:5173
```

---

## Structure

```
src/
├── api/
│   ├── client.ts          # Axios + intercepteurs JWT + refresh auto
│   └── services.ts        # Fonctions API par ressource
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx  # Sidebar + navigation
│   │   └── PageHeader.tsx # En-tête de page réutilisable
│   └── ui/
│       ├── button.tsx         # Shadcn/ui Button
│       ├── input.tsx          # Input + Label + Textarea
│       ├── dialog.tsx         # Modal Radix
│       ├── select.tsx         # Select + DropdownMenu Radix
│       ├── AvatarInitials.tsx # Avatar généré depuis le nom
│       ├── DataTable.tsx      # Table paginée + search + filtres
│       ├── ResourceModal.tsx  # Formulaire CRUD générique
│       ├── StatCard.tsx       # Carte KPI dashboard
│       └── StatusBadge.tsx    # Badge coloré par statut
├── hooks/
│   ├── useAuth.tsx        # Contexte auth + login/logout/register
│   └── useQueries.ts      # Hooks React Query pour chaque ressource
├── lib/
│   └── utils.ts           # cn(), formatCurrency(), formatDate()...
├── pages/
│   ├── AuthPages.tsx      # LoginPage + RegisterPage
│   ├── DashboardPage.tsx  # KPIs + charts + activités récentes
│   ├── LeadsPage.tsx      # CRUD leads + conversion en client
│   ├── ClientsPage.tsx    # CRUD clients
│   ├── PipelinePage.tsx   # Kanban drag & drop (dnd-kit)
│   ├── ResourcePages.tsx  # Transactions + Produits + Activités
│   ├── AutomationsPage.tsx# Configs n8n avec toggles
│   └── ProfilePage.tsx    # Profil (full_name, phone, sexe)
├── types/
│   └── index.ts           # Tous les types TypeScript du domaine
├── App.tsx                # Router + providers
└── main.tsx               # Point d'entrée
```

---

## Pages & Fonctionnalités

| Page           | URL              | Fonctionnalités                                  |
|----------------|------------------|--------------------------------------------------|
| Connexion      | /login           | Email + mot de passe, lien inscription           |
| Inscription    | /register        | Nom, email, mot de passe avec confirmation       |
| Dashboard      | /                | KPIs, graphique CA, deals par étape, activités   |
| Leads          | /leads           | CRUD complet, recherche, filtres, conversion      |
| Clients        | /clients         | CRUD complet, CA total, dernier contact           |
| Pipeline       | /pipeline        | Kanban drag & drop entre 6 étapes                |
| Transactions   | /transactions    | Historique, statuts, référence auto               |
| Produits       | /products        | Catalogue, catégories, prix, stock                |
| Activités      | /activities      | Appels, emails, réunions, notes, tâches           |
| Automations    | /automations     | 4 workflows n8n avec toggles on/off               |
| Profil         | /profile         | Modification nom, téléphone, genre, mot de passe  |

---

## Authentification

Le flux JWT est entièrement géré automatiquement :

1. Login → `access_token` + `refresh_token` stockés dans `localStorage`
2. Chaque requête → `Authorization: Bearer <token>` injecté par Axios
3. Si `401 TOKEN_EXPIRED` → refresh automatique sans déconnecter l'utilisateur
4. Si refresh échoue → redirection vers `/login`

---

## Déploiement

### Vercel (recommandé)
```bash
npm run build
# Uploader le dossier dist/ sur Vercel

# Variable d'env à configurer :
VITE_API_URL=https://votre-api.railway.app
```

### Mise à jour du proxy en production
Dans `vite.config.ts`, le proxy `/api → localhost:3000` est uniquement pour le dev.
En production, configurer `VITE_API_URL` et remplacer `baseURL: '/api'` par :
```ts
baseURL: import.meta.env.VITE_API_URL ?? '/api'
```

---

## Connexion avec le Backend

Le frontend s'attend à trouver le backend sur `/api` (proxy Vite en dev).

Assurez-vous que le backend tourne sur `http://localhost:3000` avec :
- `ALLOWED_ORIGINS=http://localhost:5173`
- Le schéma SQL Supabase déjà appliqué

Ensuite :
```bash
# Terminal 1 - Backend
cd crm-backend && npm run dev

# Terminal 2 - Frontend
cd crm-frontend && npm run dev
```
