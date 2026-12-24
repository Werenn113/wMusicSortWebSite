# Mettre le site en ligne sur un Raspberry Pi

Tout le site tourne chez toi, sur le Raspberry, avec Docker : le frontend, le backend, PostgreSQL et Redis. [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel) lui donne gratuitement une adresse en HTTPS, en `.ts.net`. Il n'y a ni domaine à acheter, ni port à ouvrir sur ta box.

## Ce qu'il faut

- Un Raspberry Pi 4 ou 5, avec au moins 2 Go de mémoire.
- Une carte SD de 32 Go ou plus. Un SSD en USB est plus rapide et plus solide.
- Le code à mettre en ligne sur la branche `main` de GitHub.

## 1. Préparer le Raspberry

Avec [Raspberry Pi Imager](https://www.raspberrypi.com/software/), installe **Raspberry Pi OS Lite (64-bit)**. La version 32 bits ne marche pas. Dans les réglages d'Imager :

- choisis `musique` comme nom d'hôte. Il fera partie de l'adresse publique du site, donc n'y mets pas ton nom ;
- crée un utilisateur avec un mot de passe solide ;
- active SSH, et règle le Wi-Fi si tu n'as pas de câble.

Démarre le Raspberry, puis connecte-toi depuis PowerShell :

```bash
ssh TON-UTILISATEUR@musique.local
```

Toutes les commandes suivantes se lancent sur le Raspberry. Installe les mises à jour, Git et Docker :

```bash
sudo apt update && sudo apt full-upgrade -y && sudo apt install -y git curl
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
sudo reboot
```

Attends une minute, puis reconnecte-toi avec la même commande `ssh`.

## 2. Obtenir l'adresse du site

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
sudo tailscale funnel --bg 8080
```

La deuxième commande affiche un lien pour créer ton compte Tailscale ou t'y connecter. La troisième peut en afficher un autre, pour autoriser Funnel. Elle donne ensuite l'adresse du site, comme `https://musique.tail1234.ts.net`. Pour la revoir : `tailscale funnel status`.

Dans la [liste de tes machines](https://login.tailscale.com/admin/machines), ouvre le menu du Raspberry et choisis **Disable key expiry**. Sinon, le site sera coupé au bout de 180 jours, jusqu'à ta prochaine connexion à Tailscale.

## 3. Récupérer le code et le configurer

```bash
git clone -b main https://github.com/Werenn113/wMusicSortWebSite.git ~/site
cd ~/site/deploy
cp .env.example .env
chmod 600 .env
nano .env
```

Chaque ligne est expliquée dans le fichier. Pour les trois secrets (`APP_KEY`, `DB_PASSWORD`, `REDIS_PASSWORD`), lance trois fois `openssl rand -hex 32`. N'utilise pas ceux de ton PC.

## 4. Autoriser l'adresse chez Google

Dans [Google Cloud](https://console.cloud.google.com/auth/clients), ouvre ton client OAuth et ajoute cette URI de redirection, avec ton adresse :

```
https://TON-ADRESSE.ts.net/api/youtube/callback
```

Dans [Audience](https://console.cloud.google.com/auth/audience), ajoute l'adresse Gmail des personnes qui relieront leur compte YouTube, 100 au plus. En mode test, elles devront le relier à nouveau tous les 7 jours.

## 5. Démarrer

```bash
docker compose build backend && docker compose build frontend && docker compose up -d
```

La première construction est longue, surtout sur une carte SD. Vérifie ensuite que tout tourne, puis ouvre l'adresse du site :

```bash
docker compose ps
```

La toute première fois, l'adresse peut mettre jusqu'à 10 minutes à être connue sur Internet. Après une coupure de courant, le site redémarre seul.

## Ensuite

Toutes ces commandes se lancent dans `~/site/deploy`.

| Besoin | Commande |
|---|---|
| Mettre à jour le site | `git pull`, puis la commande de l'étape 5 |
| Appliquer un changement de `.env` | La commande de l'étape 5 |
| Lire les erreurs du backend | `docker compose logs backend --tail 100` |
| Rendre le site privé | `sudo tailscale funnel reset` |
| Le rendre public à nouveau | `sudo tailscale funnel --bg 8080` |
| Arrêter le site, sans perdre de données | `docker compose down` |
| Libérer de la place après des mises à jour | `docker image prune` |

N'ajoute jamais `-v` à `docker compose down` : cette option efface la base de données.

De temps en temps, mets aussi à jour le Raspberry : `sudo apt update && sudo apt full-upgrade -y`.

## Sauvegardes

La base est sauvegardée chaque jour dans `deploy/backups`, avec un fichier par jour de la semaine (`jour-1.dump` pour lundi). Une carte SD peut tomber en panne, donc copie de temps en temps une sauvegarde et `.env` sur ton PC. Sur le Raspberry :

```bash
sudo install -o $USER -m 600 backups/jour-1.dump ~/sauvegarde.dump
```

Puis dans PowerShell, sur ton PC :

```bash
scp TON-UTILISATEUR@musique.local:sauvegarde.dump .
scp TON-UTILISATEUR@musique.local:site/deploy/.env sauvegarde.env
```

Range ces deux fichiers hors du dépôt : ils contiennent des données privées et tes clés.

Pour revenir à une sauvegarde (ce qui remplace les données actuelles) :

```bash
docker compose stop backend
sudo cat backups/jour-1.dump | docker compose exec -T db pg_restore -U wmusicsort -d wmusicsort --clean --if-exists
docker compose start backend
```
