[English](README.md) | [Español](README.es.md) | **Français** | [Deutsch](README.de.md)

# Trusteed Agentic Commerce pour WooCommerce

Les agents IA sont un nouveau type d'acheteur en ligne. Avec Trusteed, le réseau qui met en relation les entreprises et les agents, ils peuvent acheter dans votre boutique selon vos conditions.

- Définissez vos règles métier : qui peut acheter, jusqu'à quel montant, quelles catégories vous ne proposez pas aux agents, des limites de prix, des niveaux de stock qui vous protègent des agents frauduleux, et plus encore.
- Recevez des reçus signés. Chaque achat qu'un agent effectue par MCP via Trusteed produit un reçu signé cryptographiquement et vérifiable, dans lequel toute modification ultérieure de son contenu est détectée, et qui enregistre ce que l'agent a réellement fait, un enregistrement vérifiable du contexte signé de l'opération (il ne prouve pas l'identité de l'agent). Ce n'est pas encore une signature ni un horodatage *qualifiés* : seul, il n'est donc pas une preuve de litige prête à être présentée à une banque ou à un tribunal.
- Voyez ce que font les agents : combien ils dépensent, ce qu'ils achètent et à quelle fréquence.
- Bloquez les agents qui semblent dangereux ou qui posent problème.
- Acceptez des achats en monnaies numériques grâce au protocole X402.
- Laissez agents et marchands échanger directement, de pair à pair.
- Vérifiez si les agents peuvent acheter chez vous. Le tableau de bord Agent Readiness teste en direct si les agents IA peuvent réellement acheter dans votre boutique aujourd'hui. Il donne trois vues indépendantes (ce que disent les autres, ce que vous promettez par rapport à ce que vous faites, ce que nous avons observé), et rien n'est noté tant que ce n'est pas vérifié.

## Guide vidéo

Présentation du plugin : installation, connexion de la boutique et utilisation de chaque panneau. Vidéo en anglais (sous-titres disponibles) ou en espagnol.

[![English (anglais)](assets/video-preview-en.gif)](https://youtu.be/GygOzOj7U7A)

[English (anglais)](https://youtu.be/GygOzOj7U7A) · [Español (espagnol)](https://youtu.be/oEEeFR15Rm4)

## Captures d'écran

Chaque panneau ci-dessous correspond à un élément du menu **Trusteed** dans WooCommerce.

| Accueil | Trust Center | Mes Ventes |
|------|--------------|----------|
| ![Home](assets/screenshots/home.png) | ![Trust Center](assets/screenshots/trust-center.png) | ![My Sales](assets/screenshots/my-sales.png) |

| Mes Règles | Agents | Merchant Center |
|----------|--------|-----------------|
| ![My Rules](assets/screenshots/my-rules.png) | ![Agents](assets/screenshots/agents.png) | ![Merchant Center](assets/screenshots/merchant-center.png) |

| Reçus de confiance (Mes Ventes → Ventes IA) | Agent Readiness |
|--------------------------------------|------------------|
| ![Trust Receipts](assets/screenshots/ai-receipts.png) | ![Agent Readiness](assets/screenshots/agent-readiness.png) |

Chaque achat qu'un agent effectue par MCP via Trusteed génère un reçu de confiance signé cryptographiquement et vérifiable, un enregistrement dans lequel toute modification ultérieure est détectée, répertorié sous **Mes Ventes → Ventes IA**. Cliquez sur une ligne pour voir le détail : ID de l'agent, outil appelé, hachages d'entrée et de sortie, JWS. Vous pouvez aussi télécharger le reçu au format ZIP. L'export est une preuve vérifiable de l'intégrité de l'agent. Il sert d'appui si un acheteur affirme n'avoir jamais passé la commande, mais seul, il ne remplace pas les preuves qu'une banque ou un tribunal peut exiger en cas de litige. Les autres voies d'achat (ACP REST, WebMCP, paiement dans le navigateur) sont mesurées séparément. La couverture mesurée est publiée sur /status et /api/v1/health (`trust_receipt_coverage`).

## Fonctionnalités

Le plugin relie votre catalogue de produits aux agents d'achat IA grâce au **Model Context Protocol (MCP)**, un standard ouvert créé par Anthropic. Il ne traite jamais les paiements et ne touche pas aux données sensibles des clients. Le paiement se fait toujours sur votre checkout natif WooCommerce.

- Outils MCP pour les agents : `search_products`, `browse_categories`, `get_product_details` et `create_cart`, qui envoie l'acheteur vers le checkout natif WooCommerce.
- Synchronisation automatique du catalogue. Les produits se synchronisent via les hooks WooCommerce lorsque vous les créez, les modifiez ou les supprimez, y compris les changements de stock, et vous pouvez lancer une synchronisation complète manuelle depuis la page des réglages. Seules les données publiques du catalogue quittent votre boutique (titres, descriptions, prix, images, catégories, stock), jamais les données personnelles des clients, les commandes ni les informations de paiement.
- Vérification du token de l'agent : `create_cart` transmet le token JWS de l'agent au checkout, de sorte que la vérification de la signature et du rejeu (R002) s'exécute dans le flux normal.
- Porte d'application (HITL) : approbation humaine (human-in-the-loop) configurable pour les commandes d'agents de forte valeur.
- Renforcement SSRF : l'URL de base de l'API qui porte vos identifiants doit être en HTTPS et figurer sur une liste blanche exacte d'hôtes. Les adresses IMDS du cloud (`169.254.0.0/16`, `100.100.100.200`, `metadata.google.internal`), IPv6 unique-local (`fc00::/7`) et link-local (`fe80::/10`) sont bloquées dans tous les environnements. Loopback et RFC1918 ne fonctionnent qu'après activation explicite de `TRUSTEED_ALLOW_LOCAL_API_BASE`, désactivé par défaut.
- Comportements par défaut fail-closed : rien n'est envoyé si le secret d'application est vide, et pour vous reconnecter il faut prouver que vous êtes propriétaire du domaine, ce qui protège contre le détournement entre marchands.

## Compatibilité

| Composant | Compatible avec |
|-----------|-----------|
| WordPress | 6.0 – 7.0 |
| WooCommerce | 8.0 – 11.0 |
| PHP | 7.4+ (testé sur 8.0–8.3) |

## Prérequis

- WordPress 6.0+ avec WooCommerce 8.0+
- PHP 7.4 ou plus récent
- Un compte Trusteed ([inscrivez-vous gratuitement sur trusteed.xyz](https://trusteed.xyz))

## Installation

### Téléversement manuel (recommandé)

1. **Téléchargez le `.zip` installable** depuis la dernière Release GitHub :
   [**⬇ Dernière release : trusteed-agentic-commerce-woocommerce-&lt;version&gt;.zip**](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases/latest)
   ou parcourez toutes les versions sur la [page des Releases](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases).
2. Dans votre administration WordPress : **Extensions → Ajouter → Téléverser une extension**.
3. Sélectionnez le fichier `.zip` téléchargé et cliquez sur **Installer maintenant**.
4. Cliquez sur **Activer**.

### Depuis les sources (compiler le zip vous-même)

```bash
git clone https://github.com/Trusteedxyz/agentic-commerce-woocommerce.git
cd agentic-commerce-woocommerce
bash build-zip.sh        # outputs dist/trusteed-agentic-commerce-woocommerce-<version>.zip
```

## Configuration

1. Connectez-vous à votre **administration** WordPress.
2. Allez dans **WooCommerce → Trusteed** (ou l'élément de menu **Trusteed**).
3. Saisissez votre e-mail et votre mot de passe Trusteed, puis cliquez sur **Connect my store**. Si vous n'avez pas encore de compte, il est créé pour vous. Si vous préférez ne pas utiliser de mot de passe, cliquez sur **Connect with API key** et collez votre clé API depuis [trusteed.xyz/dashboard/settings](https://trusteed.xyz/dashboard/settings). L'interface du plugin est en anglais, sauf sur un site WordPress en espagnol.
4. Le plugin enregistre votre boutique et synchronise votre catalogue. **Test connection** vérifie la liaison et **Sync catalog now** lance une synchronisation complète quand vous le souhaitez.

Une fois connecté, tout agent compatible MCP (Claude, ChatGPT, ou un agent personnalisé créé avec LangChain, CrewAI, Vercel AI SDK et des outils similaires) peut rechercher vos produits, parcourir les catégories, lire les fiches produit et constituer des paniers. Lorsque le client est prêt à acheter, l'agent l'envoie vers votre checkout natif WooCommerce, et vos passerelles de paiement existantes (Stripe, PayPal, …) encaissent le paiement.

Le guide complet destiné aux marchands se trouve dans [`docs/MERCHANT_INSTALLATION_GUIDE.md`](docs/MERCHANT_INSTALLATION_GUIDE.md).

## FAQ

**Quelles données sont envoyées ?** Uniquement votre catalogue public de produits : titres, prix, descriptions, images, catégories et statut du stock. Aucune donnée personnelle de client, aucune information de paiement, aucun historique de commandes. Toutes les communications passent par HTTPS.

**Quels agents sont pris en charge ?** Tout agent compatible MCP : Claude (Anthropic), ChatGPT (OpenAI), et des agents personnalisés créés avec LangChain, CrewAI, Vercel AI SDK ou tout autre framework qui prend en charge le Model Context Protocol.

**Cela ralentit-il ma boutique ?** Il ajoute une requête au checkout. Le plugin communique aussi avec Trusteed quand votre catalogue change et quand un agent agit sur votre boutique. Quand un client passe une commande, agent ou personne, le plugin demande à Trusteed d'évaluer vos règles. Cette requête expire au bout de 5 secondes. Si Trusteed est injoignable, le plugin applique vos règles issues du dernier snapshot signé qu'il a récupéré. Si cela n'est pas possible non plus, le résultat suit l'option `trusteed_failure_mode` : `enforce` (la valeur par défaut) bloque la commande et `observe` l'autorise.

## Le tableau de bord de préparation agentique

**Les agents me trouvent-ils ?** est une page de votre panneau d'administration
qui répond à une seule question : lorsqu'un agent d'achat IA visite votre
boutique, obtient-il ce que vous croyez qu'il obtient ?

Aucune note unique n'est affichée. Trois colonnes, jamais moyennées, car elles
répondent à des questions différentes et peuvent légitimement se contredire :

| Colonne | Ce que c'est |
| --- | --- |
| **Ce que dit un tiers** | Le verdict d'un scanner externe, cité tel quel. Jamais réinterprété dans une échelle qui serait la nôtre : dès que l'on convertit la note d'un autre, on corrige sa propre copie |
| **Ce que vous dites correspond-il à ce que vous faites ?** | 16 vérifications qui confrontent ce que votre boutique **annonce** à ce qu'elle **répond réellement**. C'est la partie qu'aucun scanner externe ne peut faire : elle exige vos identifiants |
| **Ce que nous avons vu passer** | Le trafic agentique réel sur la période choisie : quels agents sont venus, quels outils ils ont utilisés, jusqu'où ils sont allés et où ils ont échoué |

Une vérification qui n'a pas pu être faite est signalée comme **non vérifiée**,
avec son motif. Elle n'est jamais écartée en silence ni comptée comme réussie.
« Nous n'avons pas pu regarder » et « nous avons regardé et tout allait bien »
sont deux réponses distinctes, et la page indique laquelle s'applique.

### Ce que vérifie chaque contrôle

| Contrôle | Ce qu'il détecte |
| --- | --- |
| C1 | Vous annoncez des outils que votre boutique ne sert pas |
| C2 | Vous annoncez un protocole de paiement dont le point de terminaison ne répond pas |
| C3 | Le prix du catalogue n'est pas le prix facturé |
| C4 | Annoncé disponible alors que ce n'est pas le cas |
| C5 | Votre politique de retour dit des choses différentes selon la source |
| C6 | Vous annoncez comme disponible quelque chose qui est désactivé |
| C7 | Des règles activées qui ne peuvent pas agir faute de données |
| C8 | Vos règles observent mais ne bloquent pas |
| C9 | La méthode d'identification que vous annoncez ne fonctionne pas |
| C10 | Un agent peut acheter n'importe quel montant sans votre confirmation |
| C11 | Le point de vente utilise des règles expirées |
| C12 | Des opérations sans reçu signé |
| C13 | Des adresses annoncées qui ne fonctionnent pas |
| C14 | Les agents voient des données périmées de votre boutique |
| C15 | Des justificatifs d'identité sur le point d'expirer |
| C16 | Le délai de livraison promis n'est pas celui que vous tenez |

Certains contrôles ont besoin de plus que vos réglages, et la page le dit au lieu
de laisser un vide :

- **Nécessite une boutique connectée** (C3, C4, C5, C14) : ils comparent avec
  votre catalogue réel, et sans identifiants il n'y a rien à comparer.
- **Nécessite des commandes livrées** (C16) : il compare ce que vous promettez à
  ce que vous avez réellement tenu, ce qui est impossible sans historique.
- **Rien à comparer cette fois** : C12, par exemple, n'a rien à vérifier tant
  qu'un agent n'a pas réellement finalisé un achat. Ce n'est pas un échec.

Les contrôles s'exécutent une fois par jour et la page affiche le résultat **avec
sa date**, pour qu'un verdict d'hier ressemble à un verdict d'hier. Un « tout va
bien » mis en cache et présenté comme actuel serait exactement l'auto-illusion
que cette page existe pour débusquer.

## Journal des modifications

### 2.5.18

- Ajouté : onglet « Agences avec accès » dans les Réglages du panneau : vous voyez quelles agences peuvent consulter les données de votre boutique, quand chacune y a accédé pour la dernière fois et son journal d'accès. Vous pouvez confirmer un accès en attente ou le retirer à tout moment.
- Ajouté : « Ventes par agent » : les ventes réalisées par des agents ces 30 derniers jours, par agent et par canal. Affiché lorsque Trusteed dispose des données.
- Ajouté : un sélecteur du niveau de confiance de vos règles pour les agents, et la possibilité de bloquer ou d'autoriser un agent précis.
- Modifié : les montants des règles s'affichent dans la devise de la boutique et non en centimes ; l'avertissement de champ obligatoire n'apparaît que si le champ manque.
- Modifié : lorsqu'un chiffre ne peut pas être mesuré, le panneau affiche « non mesuré » au lieu de 0.
- Modifié : textes plus clairs pour les actions des agents dans les reçus et dans les écrans de niveaux de confiance et d'agents.
- Aucun changement de base de données ni de réglages : rien à exécuter après la mise à jour.

### 2.5.17

- Modifié : la règle « Pas de biens numériques pour les agents » (R048) peut désormais se déclencher. Le plugin envoie à Trusteed quels articles du panier sont virtuels ou téléchargeables (ou des cartes cadeaux), un signal qu'il n'envoyait pas auparavant ; la règle choisie dans « Mes règles » bloque donc les achats d'agents sur ces produits.

### 2.5.16

- Modifié : nettoyage de la marque. L'avis d'administration, les métadonnées Composer et l'en-tête User-Agent utilisent désormais le nom Trusteed. Cette version inclut aussi les changements des versions 2.5.12 à 2.5.15, qui n'ont pas été publiées séparément.

Historique complet de toutes les versions (en anglais) : [CHANGELOG.md](CHANGELOG.md).

## Support

- E-mail support : support@trusteed.xyz
- Tickets GitHub : [github.com/Trusteedxyz/agentic-commerce-woocommerce/issues](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues)

## Licence

GPL-2.0-or-later. Voir [LICENSE](LICENSE) pour le texte complet.
