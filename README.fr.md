[English](README.md) | [Español](README.es.md) | **Français** | [Deutsch](README.de.md)

# Trusteed pour WooCommerce

Vérifiez d'abord votre boutique : <https://trusteed.xyz/en/audit> · Agences et intégrateurs : <https://trusteed.xyz/en/partners> (en anglais)

Des agents IA comme ChatGPT ou Claude peuvent désormais acheter pour des personnes. Ce plugin vous permet de décider ce qu'un agent peut faire dans votre boutique, et conserve une trace signée de ce qu'il a fait là où un reçu est émis.

Trusteed ne détient jamais votre argent et ne voit jamais de numéro de carte : les paiements vont sur vos propres comptes, par vos propres moyens de paiement. Le plugin est gratuit.

## Ce que vous obtenez

- **Vos règles, vérifiées au moment de la commande (checkout).** Fixez des limites de montant et de quantité, bloquez pour les agents des produits, des catégories ou des biens numériques, restreignez des pays et des horaires, et décidez jusqu'où un agent peut aller. Au moment de la commande (checkout), le plugin demande à Trusteed de vérifier vos règles.
- **Votre approbation quand vous la voulez.** Une règle peut mettre en pause un achat effectué via Trusteed jusqu'à ce que vous l'approuviez dans **My sales → To approve**. Dans le checkout propre à votre boutique, cette règle refuse l'achat d'un agent qui s'identifie.
- **Des reçus signés, là où un reçu est émis.** Un reçu de confiance est signé par Trusteed et toute modification ultérieure est détectée. L'émission d'un reçu dépend de la façon dont l'achat a été fait et des réglages de votre boutique. Les reçus émis sont listés dans **My sales → AI Sales** et chacun peut être téléchargé en ZIP. Un reçu est un enregistrement vérifiable de ce qui a été fait et de ce que vos règles ont décidé. Il ne montre pas qui est l'agent ni l'acheteur, et ce n'est ni une signature ni un horodatage électroniques qualifiés : seul, il n'est donc pas une preuve prête à l'emploi pour une banque ou un tribunal.
- **Une vue claire de l'activité des agents.** Voyez quels agents sont passés, ce qu'ils ont tenté de faire et par quel canal. Marquez un agent comme bloqué, à surveiller ou de nouveau autorisé ; vos règles appliquent ce choix au moment de la commande (checkout).
- **Un contrôle de ce que les agents voient vraiment.** **Trust → Agent readiness** compare ce que votre boutique annonce à ce qu'elle répond, et indique ce qui n'a pas pu être vérifié et pourquoi.

### Où en est chaque partie

| État | Quoi |
|------|------|
| Disponible | Découverte du catalogue par les agents (recherche, catégories, fiche produit) et synchronisation du catalogue |
| Avec accompagnement | Règles au moment de la commande (checkout), approbation des achats, reçus signés, outils WebMCP de paiement pour les agents de navigateur |
| Prévu | Le mode **Enforce** du réglage de signature des agents de navigateur (voir plus bas) |
| En test (sans argent réel) | Paiements qu'un agent règle lui-même via Trusteed (x402, ACP, PayPal) |

## Guide vidéo

[English (anglais)](https://youtu.be/GygOzOj7U7A) · [Español (espagnol)](https://youtu.be/oEEeFR15Rm4)

## Prérequis

| Composant | Version |
|-----------|---------|
| WordPress | 6.6 ou plus récent (testé jusqu'à 7.2) |
| WooCommerce | 8.0 ou plus récent (testé jusqu'à 11.0) |
| PHP | 8.1 ou plus récent |

Votre boutique doit être accessible en HTTPS et les permaliens ne doivent pas être sur « Simple ». Le plugin déclare sa compatibilité avec le stockage des commandes haute performance (HPOS) de WooCommerce et avec les blocs Panier/Paiement. Il vous faut un compte Trusteed ; si vous n'en avez pas, la connexion en crée un.

## Installation

1. Dans WordPress : **Extensions → Ajouter**, cherchez « Trusteed for WooCommerce », cliquez sur **Installer maintenant**, puis **Activer**.
2. Sinon, téléchargez le `.zip` de la [dernière version publiée](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases/latest) et utilisez **Extensions → Ajouter → Téléverser une extension**.

Pour générer le zip vous-même :

```bash
git clone https://github.com/Trusteedxyz/agentic-commerce-woocommerce.git
cd agentic-commerce-woocommerce
bash build-zip.sh
```

## Connecter votre boutique

1. Ouvrez le menu **Trusteed** dans l'administration WordPress. Tant que la boutique n'est pas connectée, le panneau affiche un lien, **WooCommerce → Trusteed**, vers la page de connexion.
2. Saisissez votre e-mail Trusteed et un mot de passe, puis cliquez sur **Connect my store**. Si vous n'avez pas encore de compte, il est créé. Un nouveau mot de passe doit comporter au moins 10 caractères avec majuscules et minuscules, un chiffre et un symbole. Un compte qui se connecte avec Google n'a pas de mot de passe et ne peut pas utiliser ce formulaire.
3. La page affiche **Connected** et le point d'accès MCP de votre boutique. **Test connection** vérifie la liaison.
4. Votre catalogue n'est pas envoyé au moment de la connexion. Il est envoyé en arrière-plan après le prochain contrôle horaire du plugin, puis à chaque modification d'un produit. Pour l'envoyer tout de suite, cliquez sur **Sync catalog now**. Les tâches en arrière-plan dépendent de l'exécution des tâches planifiées de votre site (Action Scheduler ou WP-Cron).

Pour reconnecter une boutique déjà enregistrée chez Trusteed, utilisez **Connect with API key** ; il ne peut pas créer de nouvelle boutique. Si Trusteed vous demande de prouver que vous contrôlez le domaine, le plugin publie quelques minutes un jeton temporaire à `/.well-known/amcp-verify.txt` pendant la reconnexion.

Le guide complet se trouve dans [`docs/MERCHANT_INSTALLATION_GUIDE.md`](docs/MERCHANT_INSTALLATION_GUIDE.md).

## Ce que les agents peuvent faire dans votre boutique

- Rechercher vos produits, parcourir vos catégories et lire le détail d'un produit, y compris les variations des produits variables. Ces outils sont servis par Trusteed à partir du catalogue que le plugin tient synchronisé.
- Composer un panier et conduire l'acheteur vers votre paiement WooCommerce habituel, où vos propres moyens de paiement encaissent.
- Lire un court guide sur votre propre site, `/llms.txt`, qui explique comment acheter chez vous. Le plugin ne le sert que si la boutique est connectée et que rien d'autre ne répond à cette adresse. Il reflète aussi sur votre domaine les documents de découverte que Trusteed génère pour votre boutique (`/.well-known/ucp`, `/.well-known/ucp-capabilities.json`, `/.well-known/agent-card.json`), avec un cache de 5 minutes. Votre serveur web doit transmettre à WordPress les requêtes vers `/.well-known/`.

Si vous voulez que les commandes qu'un agent conclut soient créées directement dans votre boutique, voir **Agent orders** plus bas. C'est désactivé tant que vous ne l'activez pas.

## Votre panneau

Tout se trouve dans le menu **Trusteed** de l'administration WordPress :

| Menu | Ce que vous y faites |
|------|----------------------|
| **Home** | État de la protection, confiance et activité des agents en un coup d'œil |
| **My sales** | Vos commandes, **AI Sales** (achats d'agents avec leur reçu, lorsqu'il a été émis), **To approve**, et l'**Operation record** d'un achat, étape par étape |
| **Agents** | Quels agents sont passés ; en bloquer un, le marquer à surveiller ou l'autoriser de nouveau à acheter |
| **My rules** | Activer ou désactiver des règles et choisir jusqu'où les agents peuvent aller : **Quote without charging**, **Purchase with approval** ou **Delegated purchase**. Chaque palier affiche son propre état dans le panneau |
| **Payment methods** | Choisir les moyens de paiement acceptés de la part des agents, dont le compte Stripe ou PayPal que vous utilisez déjà dans WooCommerce. Ceux qui ne sont pas encore disponibles sont marqués « Coming soon » |
| **Trust** | Vue d'ensemble, **Agent readiness** et sécurité et audit |
| **Settings** | General, Checkout, Certification and WebMCP, et l'onglet **Agencies with access**, qui n'apparaît que lorsque Trusteed le propose pour votre boutique : voir quelles agences peuvent consulter les données de votre boutique et retirer leur accès quand vous le souhaitez |

<!-- Captures à refaire depuis une boutique de démonstration pour le menu à 7 entrées : Home, My sales (To approve), Agents, My rules (palier de confiance), Payment methods, Trust (Agent readiness), Settings. -->

### Agent readiness

**Trust → Agent readiness** (« Can AI agents buy here? ») présente trois vues séparées et ne les fusionne jamais en une note : **What others say** (outils indépendants, cités tels qu'ils les publient), **What you promise vs. what you do** et **What we've seen** (agents passés et ce qu'ils ont tenté). Ce qui n'a pas pu être vérifié est indiqué comme non vérifié, avec la raison.

## Réglages facultatifs

Ouvrez **WooCommerce → Trusteed** (la page de connexion ; **Settings → General** du panneau y renvoie) et cherchez **Checkout protection** :

| Réglage | Par défaut | Ce qu'il fait |
|---------|------------|---------------|
| If Trusteed does not answer | **Block (recommended)** | Un agent IA qui ne peut pas être vérifié ne passe pas. Les acheteurs ne sont pas bloqués pour cette raison. **Allow and record** : le paiement passe en général et la vérification manquée est enregistrée ; un agent dont l'identité ne peut pas être vérifiée reste arrêté. Prévu pour une courte période d'essai. Le changement prend effet après désactivation puis réactivation du plugin. |
| Browser agents with a signature | **Observe** | Vérifie la signature d'un agent IA qui navigue sur votre site et enregistre le résultat, sans rien changer. **Enforce** figure dans le réglage mais ne prend effet que lorsque Trusteed active la vérification complète des signatures (Prévu). **Off** ne vérifie pas les signatures. |
| WebMCP checkout tools | **Off** | Ajoute des outils à votre page de paiement pour les agents IA qui naviguent sur votre site. Ils ne passent jamais la commande et n'encaissent jamais : l'acheteur confirme. |
| Agent orders | **Off** | Permet à Trusteed de demander des tarifs d'expédition et de créer des commandes dans votre boutique pour des agents IA, via trois connexions protégées (`/quote`, `/orders`, `/orders/{id}/paid`). Un paiement n'est marqué comme payé que lorsque votre propre compte Stripe ou PayPal le confirme ; sinon la commande est mise **On hold** pour que vous la vérifiiez. Les paiements que l'agent règle lui-même sont en test (sans argent réel). |

Sur la même page : **Returns and withdrawal page**. Choisissez la page publiée où votre boutique explique les retours et le droit de rétractation. Si vous n'en choisissez aucune, le plugin utilise la page « Remboursements et retours » de WooCommerce (WooCommerce → Réglages → Avancé) si elle est publiée.

Quand un assistant IA achète via Trusteed, la commande reçoit une note privée, visible uniquement par vous et votre équipe, indiquant quand l'approbation a été enregistrée. La note ne contient aucune donnée personnelle.

## Si Trusteed est injoignable

Chaque vérification au moment de la commande attend au maximum 5 secondes. Si Trusteed ne répond pas, le plugin applique en local un ensemble limité de vos règles valables pour toute la boutique (par exemple un montant maximal de commande ou des pays bloqués), à partir d'une copie signée de vos règles téléchargée ces dernières minutes, si elle est disponible. Ce qui arrive alors à la commande d'un agent dépend de **If Trusteed does not answer**. Une panne ne retient pas à elle seule la commande d'un acheteur ; seule peut le faire une règle valable pour toute la boutique que vous avez fixée pour tous et que le plugin peut appliquer en local.

## Ce qui quitte votre boutique

Toutes les requêtes utilisent HTTPS et vont vers l'API de Trusteed (`api.trusteed.xyz`, sauf si votre installation est configurée autrement), hormis les vérifications de paiement décrites plus bas. La liste complète, requête par requête, avec ce que porte chacune et quand elle a lieu, figure sous **External services** dans [`readme.txt`](readme.txt). En bref :

- **Catalogue** : pour chaque produit publié, son id, nom, SKU, prix et prix soldé, devise, statut et quantité de stock, lien, description et description courte (sans balises), catégories, images (URL et texte alternatif), étiquettes, type et, pour les produits variables, leurs variations. Ni données clients ni historique des commandes.
- **À chaque commande (checkout), y compris celle de clients ordinaires sans aucun agent IA** : les données nécessaires pour vérifier vos règles : total du panier, devise, nombre d'articles, codes promo, id de produit, quantité et prix unitaire de chaque ligne, catégories des produits, pays de facturation et de livraison, id du moyen de paiement et signaux comme « bien numérique » ou « carte cadeau ». Ni le nom, ni l'e-mail, ni le téléphone, ni l'adresse postale du client.
- **Quand une commande passe à Terminée**, pour toutes les commandes et pas seulement celles des agents : id et numéro de commande, devise, total, dates de création et d'achèvement et, pour les commandes d'agents, la référence Trusteed. Aucune donnée client.
- **Quand une commande d'agent est passée, remboursée ou annulée, ou que ses vérifications n'ont pas pu s'exécuter** : l'identifiant de l'agent, l'id de la commande et, pour une nouvelle commande, son total et sa devise.
- **Chaque heure** : un contrôle avec vos réglages d'affichage des taxes et l'adresse, le titre et la date de dernière modification de vos pages publiées de Conditions, Confidentialité et Retours. Si la dernière synchronisation complète du catalogue date de plus de 4,5 heures environ, une synchronisation complète est mise en file.
- **Une fois par jour, lors d'un changement de réglages et quand l'état de cette case change dans les réglages du pont WebMCP** : un rapport signé avec la version du plugin, les signaux de panier qu'il fournit, l'état d'« Agent orders » et celui du réglage « Catalog and score for browser agents » du pont. Ce réglage appartient au plugin distinct du pont WebMCP et est désactivé par défaut ; ce plugin ne le modifie pas, il en rapporte seulement l'état. Si l'horloge du serveur de votre boutique est décalée de plus de 10 minutes, Trusteed n'active pas ce réglage tant que l'heure n'est pas corrigée ; la désactivation s'applique toujours. [traduction sans relecture native]
- **Si vous activez l'option Stripe ou PayPal dans Payment methods** : votre clé Stripe ou vos identifiants PayPal, envoyés depuis votre serveur à Trusteed lorsque vous l'activez, puis de nouveau si ces identifiants changent. Désactivé par défaut. Nous recommandons une clé Stripe restreinte (`rk_…`) avec uniquement « PaymentIntents: Write ». Trusteed n'accepte que les clés restreintes (une clé `sk_` est refusée). Pour cesser de la partager, utilisez le bouton de désactivation du panneau et révoquez la clé dans Stripe. [traduction sans relecture native]
- **Si vous utilisez Agent orders** : votre boutique demande directement à Stripe ou PayPal, avec vos propres identifiants, si le paiement a été reçu.

Déconnecter ou désinstaller prévient aussi Trusteed pour désactiver votre boutique.

## Déconnecter et désinstaller

- **Disconnect store** (page de connexion) met fin à la connexion : votre clé API expire, la boutique est marquée inactive pour que les agents ne puissent plus l'atteindre et le plugin supprime ses identifiants enregistrés. Les données de catalogue déjà synchronisées sont conservées pour que la reconnexion n'exige pas une synchronisation complète ; pour les faire effacer, voir notre [Politique de confidentialité](https://trusteed.xyz/en/privacy).
- **Désactiver** le plugin l'arrête mais ne déconnecte pas la boutique. Déconnectez d'abord.
- **Désinstaller** demande à Trusteed de désactiver la boutique (s'il est injoignable, la désinstallation continue) puis supprime de votre base de données tous les réglages et secrets du plugin.

## Dépannage

Le plugin écrit ses diagnostics dans **WooCommerce → Statut → Journaux**, source `trusteed`. Les clés, jetons, en-têtes d'autorisation, mots de passe et adresses e-mail sont masqués, et les lignes de débogage ne sont écrites que si `WP_DEBUG` est actif. Si le catalogue n'arrive pas, vérifiez que les tâches planifiées de votre site s'exécutent ou cliquez sur **Sync catalog now**.

## FAQ

**Trusteed encaisse-t-il les paiements ?** Non. Vos moyens de paiement encaissent, sur vos propres comptes. Trusteed ne voit jamais de numéro de carte.

**Quels agents fonctionnent ?** Les agents compatibles avec le Model Context Protocol (MCP), par exemple Claude ou ChatGPT, ou créés avec LangChain, CrewAI ou le Vercel AI SDK.

**Cela ralentit-il ma boutique ?** Les pages de votre boutique n'attendent pas Trusteed. Au moment de la commande, le plugin demande à Trusteed de vérifier vos règles et attend au maximum 5 secondes. Les changements de catalogue sont envoyés en arrière-plan, et il y a un contrôle par heure.

**Des données clients quittent-elles ma boutique ?** Le plugin n'envoie ni noms, ni e-mails, ni téléphones, ni adresses postales de clients. Il envoie en revanche le pays de facturation et de livraison et le panier au moment de la commande, ainsi que les totaux des commandes terminées : voir « Ce qui quitte votre boutique ».

## Support

- E-mail : support@trusteed.xyz
- Tickets : [GitHub](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues)
- Signalements de sécurité : voir [SECURITY.md](SECURITY.md)
- Remerciements de sécurité : voir [SECURITY.md](SECURITY.md)

## Journal des modifications

Toutes les versions : [CHANGELOG.md](CHANGELOG.md).

## Licence

GPL-2.0-or-later. Voir [LICENSE](LICENSE) pour le texte complet.
