# MerciCRM — Guide d'installation des workflows n8n

## Fichiers inclus

| Fichier | Workflow | Déclencheur |
|---|---|---|
| `01-email-nouveau-lead.json` | Email de bienvenue au lead | Webhook (appel depuis le frontend) |
| `02-rappel-client-inactif.json` | Relance clients sans contact 30j | Cron — tous les jours à 8h |
| `03-export-google-sheets.json` | Export Transactions + Clients | Cron — chaque nuit à 2h |
| `04-alerte-deal-bloque.json` | Alerte deals bloqués 7j+ | Cron — chaque lundi à 9h |

---

## Étape 1 — Variables d'environnement dans n8n Cloud

Dans n8n Cloud → **Settings → Environment Variables**, créer :

| Variable | Valeur | Utilisée par |
|---|---|---|
| `MERCICRM_API_URL` | `https://votre-api.railway.app/api` | Workflows 2, 3, 4 |
| `MERCICRM_API_TOKEN` | Token JWT d'un compte admin (voir note) | Workflows 2, 3, 4 |
| `MERCICRM_ADMIN_EMAIL` | `votre@email.com` | Workflows 3, 4 |

> **Comment obtenir MERCICRM_API_TOKEN :**
> Faites un `POST /api/auth/login` avec vos identifiants admin.
> Copiez le `access_token` retourné. Attention : il expire après 7 jours.
> Pour une solution permanente, créez un compte dédié "n8n-bot" et stockez
> son refresh token pour le renouveler automatiquement.

---

## Étape 2 — Credentials à configurer dans n8n

### Gmail OAuth2
1. n8n Cloud → **Credentials → New → Gmail OAuth2**
2. Suivre le flux Google OAuth — autoriser l'accès à Gmail
3. Nommer la credential **"Gmail account"** (correspond aux workflows)

### Google Sheets OAuth2 (workflow 3 seulement)
1. n8n Cloud → **Credentials → New → Google Sheets OAuth2**
2. Même compte Google ou compte différent
3. Nommer **"Google Sheets account"**

---

## Étape 3 — Importer les workflows

Pour chaque fichier JSON :
1. n8n Cloud → **Workflows → New → Import from file**
2. Sélectionner le fichier `.json`
3. Vérifier que les credentials sont bien assignés sur chaque nœud Gmail/Sheets
4. Activer le workflow (toggle en haut à droite)

---

## Étape 4 — Configuration spécifique par workflow

### Workflow 1 — Email nouveau lead
Après import :
1. Cliquer sur le nœud **"Webhook — Nouveau lead"**
2. Copier l'URL de production (ex: `https://xxx.app.n8n.cloud/webhook/mercicrm-new-lead`)
3. Dans votre frontend, ajouter dans `src/api/services.ts` :

```ts
// Après la création d'un lead
export const leadsApi = {
  ...crudApi<Lead>('leads'),
  convert: ...,
  // Appel webhook n8n après création
  notifyN8n: async (lead: Lead) => {
    const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_NEW_LEAD
    if (!webhookUrl) return
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lead),
    }).catch(console.error) // silencieux si n8n est down
  }
}
```

4. Dans `LeadsPage.tsx`, après `create.mutateAsync(formData)` :
```ts
const handleSubmit = async (formData: FormData) => {
  const newLead = await create.mutateAsync(formData)
  // Déclencher le workflow n8n en arrière-plan
  leadsApi.notifyN8n(newLead).catch(console.error)
}
```

5. Ajouter dans `.env` :
```
VITE_N8N_WEBHOOK_NEW_LEAD=https://xxx.app.n8n.cloud/webhook/mercicrm-new-lead
```

---

### Workflow 3 — Export Google Sheets
1. Créer un Google Sheets avec exactement **2 feuilles** :
   - Feuille 1 : renommer en `Transactions`
   - Feuille 2 : renommer en `Clients`
2. Copier l'ID du Sheets depuis son URL :
   `https://docs.google.com/spreadsheets/d/**ID_ICI**/edit`
3. Dans n8n, ouvrir les 4 nœuds Google Sheets et remplacer
   `REMPLACER_PAR_ID_GOOGLE_SHEET` par cet ID

---

## Étape 5 — Tester chaque workflow

| Workflow | Comment tester |
|---|---|
| 1 — Email lead | Cliquer "Test workflow" dans n8n, puis créer un lead dans MerciCRM |
| 2 — Rappel inactif | Cliquer "Execute workflow" manuellement |
| 3 — Export Sheets | Cliquer "Execute workflow" manuellement et vérifier le Sheets |
| 4 — Alerte deal | Cliquer "Execute workflow" manuellement (avoir des deals ouverts) |

---

## Résolution des erreurs courantes

| Erreur | Cause | Solution |
|---|---|---|
| `401 Unauthorized` sur les appels API | Token expiré | Renouveler MERCICRM_API_TOKEN |
| `403 Forbidden` sur Gmail | Credential OAuth expiré | Reconnecter dans Credentials |
| `404` sur Google Sheets | Mauvais ID de Sheets | Vérifier l'ID dans l'URL du Sheets |
| Webhook non reçu | URL webhook de test ≠ production | Utiliser l'URL "Production" dans n8n |
| Email non envoyé | Lead sans email | Normal — le nœud IF filtre les leads sans email |
