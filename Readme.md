# MerciCRM

CRM simple et moderne pour commerçants et indépendants — gérez vos leads, clients, pipeline et ventes en un seul endroit.

---

## Fonctionnalités

- **Tableau de bord** — KPIs en temps réel (leads actifs, clients, CA encaissé, pipeline ouvert), graphique des ventes sur 6 mois et répartition des deals par étape
- **Leads** — Gestion complète des prospects avec statuts (Chaud, Froid, Prospect), sources, recherche et filtres avancés, et conversion en client en un clic
- **Clients** — Suivi des clients actifs avec CA total, dernier contact et historique complet
- **Pipeline Kanban** — Visualisation drag & drop de vos opportunités à travers 6 étapes (Nouveau → Qualifié → Proposition → Négociation → Gagné → Perdu). Quand un deal passe en Gagné, une transaction est créée automatiquement.
- **Transactions** — Historique de toutes vos ventes avec statut modifiable directement dans le tableau et lien vers le client concerné
- **Produits** — Catalogue de vos produits et services avec catégories et prix
- **Activités** — Journal de toutes vos interactions (appels, emails, réunions, notes, tâches) liées à vos leads et clients
- **Automations n8n** — 4 workflows prêts à l'emploi : email de bienvenue au nouveau lead, relance des clients inactifs depuis 30 jours, export nocturne vers Google Sheets, et alerte hebdomadaire pour les deals bloqués
- **Authentification** — Inscription, connexion sécurisée avec JWT, refresh automatique des tokens et gestion du profil (nom, téléphone, genre, mot de passe)

---

## Technologies

**Backend**
- Node.js + Express
- Supabase (PostgreSQL)
- JSON Web Tokens (JWT)
- Helmet, CORS, Rate limiting

**Frontend**
- React 18 + TypeScript
- Vite
- Tailwind CSS + shadcn/ui
- TanStack React Query
- React Hook Form + Zod
- React Router v6
- Axios
- @dnd-kit (Kanban)
- Recharts

**Automations**
- n8n (Cloud ou self-hosted)
- Gmail API
- Google Sheets API