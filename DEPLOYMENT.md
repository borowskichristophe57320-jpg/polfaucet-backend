# Guide de Déploiement PolFaucet Backend

## Prérequis

- Une base de données MySQL/TiDB
- Un compte Railway.app, Render.com, ou Heroku
- Git et GitHub

## Déploiement sur Railway (Recommandé)

### Étape 1 : Préparer le code

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/polfaucet-backend.git
git push -u origin main
```

### Étape 2 : Créer un projet Railway

1. Allez sur https://railway.app
2. Cliquez sur "New Project"
3. Sélectionnez "Deploy from GitHub"
4. Autorisez Railway et sélectionnez votre repo

### Étape 3 : Configurer les variables d'environnement

Dans le dashboard Railway :

1. Allez dans "Variables"
2. Ajoutez les variables suivantes :

```
DATABASE_URL=mysql://user:password@host:3306/polfaucet
JWT_SECRET=your-secret-key-here-change-this
PORT=3000
NODE_ENV=production
VITE_APP_ID=polfaucet-app
```

### Étape 4 : Déployer

Railway déploiera automatiquement à chaque push sur `main`.

L'URL de votre API sera quelque chose comme : `https://polfaucet-api-prod.up.railway.app`

## Déploiement sur Render

### Étape 1 : Préparer le code

Même que Railway (voir ci-dessus)

### Étape 2 : Créer un service Web

1. Allez sur https://render.com
2. Cliquez sur "New +"
3. Sélectionnez "Web Service"
4. Connectez votre repo GitHub

### Étape 3 : Configurer

- **Build Command** : `npm install && npm run build`
- **Start Command** : `npm start`

### Étape 4 : Variables d'environnement

Ajoutez les mêmes variables que Railway dans la section "Environment".

## Déploiement sur Heroku

### Étape 1 : Installer Heroku CLI

```bash
curl https://cli-assets.heroku.com/install.sh | sh
```

### Étape 2 : Créer l'app

```bash
heroku login
heroku create polfaucet-api
```

### Étape 3 : Configurer les variables

```bash
heroku config:set DATABASE_URL=mysql://user:password@host:3306/polfaucet
heroku config:set JWT_SECRET=your-secret-key-here
heroku config:set NODE_ENV=production
```

### Étape 4 : Déployer

```bash
git push heroku main
```

## Configuration du Frontend

Mettez à jour le fichier `client/src/main.tsx` pour pointer vers votre backend :

```typescript
const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "https://your-backend-url.com/api/trpc",
      transformer: superjson,
      fetch(input, init) {
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
        });
      },
    }),
  ],
});
```

## Vérification

Testez votre API :

```bash
curl https://your-backend-url.com/health
```

Vous devriez voir :

```json
{"status":"ok","timestamp":"2026-04-19T14:00:00.000Z"}
```

## Troubleshooting

### Erreur de connexion à la base de données

Vérifiez que :
- `DATABASE_URL` est correct
- La base de données est accessible depuis le serveur
- Les credentials sont valides

### Erreur CORS

Vérifiez que votre domaine frontend est dans la liste `origin` du CORS dans `src/index.ts`.

### Erreur JWT

Assurez-vous que `JWT_SECRET` est défini et le même sur tous les serveurs.

## Support

Pour plus d'aide, consultez :
- Railway : https://docs.railway.app
- Render : https://render.com/docs
- Heroku : https://devcenter.heroku.com
