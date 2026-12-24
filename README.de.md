[English](README.md) | [Español](README.es.md) | [Français](README.fr.md) | **Deutsch**

# Trusteed für WooCommerce

Prüfen Sie zuerst Ihren Shop: <https://trusteed.xyz/en/audit> · Agenturen und Integratoren: <https://trusteed.xyz/en/partners> (auf Englisch)

KI-Agenten wie ChatGPT oder Claude können inzwischen für Menschen einkaufen. Dieses Plugin lässt Sie entscheiden, was ein Agent in Ihrem Shop tun darf, und führt dort, wo ein Beleg ausgestellt wird, eine signierte Aufzeichnung dessen, was er getan hat.

Trusteed hält nie Ihr Geld und sieht nie Kartennummern: Zahlungen gehen über Ihre eigenen Zahlungsmethoden auf Ihre eigenen Konten. Das Plugin ist kostenlos.

## Was Sie bekommen

- **Ihre Regeln, geprüft in Ihrem Checkout.** Legen Sie Grenzen für Beträge und Mengen fest, sperren Sie für Agenten Produkte, Kategorien oder digitale Güter, schränken Sie Länder und Zeiten ein und bestimmen Sie, wie weit ein Agent gehen darf. Im Checkout bittet das Plugin Trusteed, Ihre Regeln zu prüfen.
- **Ihre Freigabe, wenn Sie sie wollen.** Eine Regel kann einen über Trusteed getätigten Kauf anhalten, bis Sie ihn unter **My sales → To approve** freigeben. Im eigenen Checkout Ihres Shops lehnt diese Regel den Kauf eines Agenten ab, der sich ausweist.
- **Signierte Belege, wo einer ausgestellt wird.** Ein Vertrauensbeleg wird von Trusteed signiert, und jede spätere Änderung wird erkannt. Ob ein Beleg ausgestellt wird, hängt davon ab, wie der Kauf zustande kam und wie Ihr Shop eingestellt ist. Die ausgestellten Belege stehen unter **My sales → AI Sales**, und jeder lässt sich als ZIP-Datei herunterladen. Ein Beleg ist eine überprüfbare Aufzeichnung dessen, was getan wurde und was Ihre Regeln entschieden haben. Er zeigt nicht, wer der Agent oder der Käufer ist, und er ist weder eine qualifizierte elektronische Signatur noch ein qualifizierter Zeitstempel; für sich allein ist er daher kein fertiger Nachweis für eine Bank oder ein Gericht.
- **Ein klarer Überblick über die Agentenaktivität.** Sehen Sie, welche Agenten da waren, was sie versucht haben und über welchen Kanal. Markieren Sie einen Agenten als gesperrt, zur Beobachtung oder wieder erlaubt; Ihre Regeln wenden diese Wahl im Checkout an.
- **Eine Prüfung dessen, was Agenten wirklich sehen.** **Trust → Agent readiness** vergleicht, was Ihr Shop ankündigt, mit dem, was er tatsächlich beantwortet, und sagt, was nicht geprüft werden konnte und warum.

### Wo jeder Teil steht

| Stand | Was |
|-------|-----|
| Verfügbar | Katalogerkennung durch Agenten (Suche, Kategorien, Produktdetails) und Katalogsynchronisierung |
| Mit Begleitung | Regeln im Checkout, Freigabe von Käufen, signierte Belege, WebMCP-Checkout-Werkzeuge für Browser-Agenten |
| Geplant | Der Modus **Enforce** der Signatureinstellung für Browser-Agenten (siehe unten) |
| In Erprobung (ohne echtes Geld) | Zahlungen, die ein Agent selbst über Trusteed abwickelt (x402, ACP, PayPal) |

## Video-Anleitung

[English (Englisch)](https://youtu.be/GygOzOj7U7A) · [Español (Spanisch)](https://youtu.be/oEEeFR15Rm4)

## Voraussetzungen

| Komponente | Version |
|------------|---------|
| WordPress | 6.6 oder neuer (getestet bis 7.2) |
| WooCommerce | 8.0 oder neuer (getestet bis 11.0) |
| PHP | 8.1 oder neuer |

Ihr Shop muss über HTTPS erreichbar sein, und die Permalinks dürfen nicht auf „Einfach“ stehen. Das Plugin erklärt Kompatibilität mit der High-Performance-Order-Storage (HPOS) von WooCommerce und mit den Warenkorb-/Checkout-Blöcken. Sie benötigen ein Trusteed-Konto; falls Sie keines haben, wird es beim Verbinden angelegt.

## Installation

1. In WordPress: **Plugins → Neu hinzufügen**, nach „Trusteed for WooCommerce“ suchen, **Jetzt installieren**, dann **Aktivieren**.
2. Alternativ laden Sie die `.zip`-Datei der [neuesten Version](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases/latest) herunter und nutzen **Plugins → Neu hinzufügen → Plugin hochladen**.

Um die ZIP-Datei selbst zu erzeugen:

```bash
git clone https://github.com/Trusteedxyz/agentic-commerce-woocommerce.git
cd agentic-commerce-woocommerce
bash build-zip.sh
```

## Shop verbinden

1. Öffnen Sie das Menü **Trusteed** im WordPress-Admin. Solange der Shop nicht verbunden ist, zeigt das Panel einen Link, **WooCommerce → Trusteed**, zur Verbindungsseite.
2. Geben Sie Ihre Trusteed-E-Mail und ein Passwort ein und klicken Sie auf **Connect my store**. Haben Sie noch kein Konto, wird eines angelegt. Ein neues Passwort braucht mindestens 10 Zeichen mit Groß- und Kleinbuchstaben, einer Ziffer und einem Sonderzeichen. Ein Konto, das sich mit Google anmeldet, hat kein Passwort und kann dieses Formular nicht nutzen.
3. Die Seite zeigt **Connected** und den MCP-Endpunkt Ihres Shops. **Test connection** prüft die Verbindung.
4. Ihr Katalog wird nicht im Moment des Verbindens gesendet. Er wird im Hintergrund nach der nächsten stündlichen Meldung des Plugins gesendet und danach bei jeder Änderung eines Produkts. Um ihn sofort zu senden, klicken Sie auf **Sync catalog now**. Hintergrundaufgaben setzen voraus, dass die geplanten Aufgaben Ihrer Website (Action Scheduler oder WP-Cron) laufen.

Um einen bereits bei Trusteed vorhandenen Shop erneut zu verbinden, nutzen Sie **Connect with API key**; damit lässt sich kein neuer Shop anlegen. Verlangt Trusteed den Nachweis, dass Sie die Domain kontrollieren, veröffentlicht das Plugin während des erneuten Verbindens einige Minuten lang ein temporäres Token unter `/.well-known/amcp-verify.txt`.

Die vollständige Anleitung steht in [`docs/MERCHANT_INSTALLATION_GUIDE.md`](docs/MERCHANT_INSTALLATION_GUIDE.md).

## Was Agenten in Ihrem Shop tun können

- Ihre Produkte suchen, Ihre Kategorien durchsuchen und Produktdetails lesen, einschließlich der Varianten variabler Produkte. Diese Werkzeuge stellt Trusteed anhand des Katalogs bereit, den das Plugin synchron hält.
- Einen Warenkorb zusammenstellen und den Käufer in Ihren normalen WooCommerce-Checkout leiten, wo Ihre eigenen Zahlungsmethoden die Zahlung einziehen.
- Eine kurze Anleitung auf Ihrer eigenen Website lesen, `/llms.txt`, die erklärt, wie man bei Ihnen kauft. Das Plugin liefert sie nur, wenn der Shop verbunden ist und unter dieser Adresse nichts anderes antwortet. Es spiegelt außerdem die Erkennungsdokumente, die Trusteed für Ihren Shop erzeugt (`/.well-known/ucp`, `/.well-known/ucp-capabilities.json`, `/.well-known/agent-card.json`), auf Ihrer eigenen Domain, mit 5 Minuten Cache. Ihr Webserver muss Anfragen an `/.well-known/` an WordPress weiterreichen.

Wenn Bestellungen, die ein Agent abschließt, direkt in Ihrem Shop angelegt werden sollen, siehe **Agent orders** unten. Das ist aus, solange Sie es nicht einschalten.

## Ihr Panel

Alles liegt im Menü **Trusteed** im WordPress-Admin:

| Menü | Was Sie dort tun |
|------|------------------|
| **Home** | Schutzstatus, Vertrauen und Agentenaktivität auf einen Blick |
| **My sales** | Ihre Bestellungen, **AI Sales** (Käufe von Agenten mit ihrem Beleg, sofern einer ausgestellt wurde), **To approve** und der **Operation record** eines Kaufs, Schritt für Schritt |
| **Agents** | Welche Agenten kamen; einen sperren, zur Beobachtung markieren oder wieder kaufen lassen |
| **My rules** | Regeln ein- oder ausschalten und wählen, wie weit Agenten gehen dürfen: **Quote without charging**, **Purchase with approval** oder **Delegated purchase**. Jede Stufe zeigt im Panel ihren eigenen Stand |
| **Payment methods** | Die Zahlungsmethoden wählen, die Sie von Agenten akzeptieren, einschließlich des Stripe- oder PayPal-Kontos, das Sie schon in WooCommerce nutzen. Noch nicht verfügbare sind mit „Coming soon“ markiert |
| **Trust** | Übersicht, **Agent readiness** sowie Sicherheit und Audit |
| **Settings** | General, Checkout, Certification and WebMCP und der Reiter **Agencies with access**, der nur erscheint, wenn Trusteed ihn für Ihren Shop anbietet: sehen, welche Agenturen die Daten Ihres Shops einsehen können, und ihnen den Zugriff jederzeit entziehen |

<!-- Screenshots aus einem Demo-Shop für das Menü mit 7 Einträgen neu erstellen: Home, My sales (To approve), Agents, My rules (Vertrauensstufe), Payment methods, Trust (Agent readiness), Settings. -->

### Agent readiness

**Trust → Agent readiness** („Can AI agents buy here?“) zeigt drei getrennte Ansichten und fasst sie nie zu einer Note zusammen: **What others say** (unabhängige Werkzeuge, so zitiert, wie sie veröffentlichen), **What you promise vs. what you do** und **What we've seen** (Agenten, die da waren, und was sie versucht haben). Was nicht geprüft werden konnte, erscheint als nicht geprüft, mit Begründung.

## Optionale Einstellungen

Öffnen Sie **WooCommerce → Trusteed** (die Verbindungsseite; **Settings → General** im Panel verlinkt darauf) und suchen Sie **Checkout protection**:

| Einstellung | Standard | Was sie bewirkt |
|-------------|----------|-----------------|
| If Trusteed does not answer | **Block (recommended)** | Ein KI-Agent, der nicht geprüft werden kann, kommt nicht durch. Käufer werden deswegen nicht blockiert. **Allow and record**: Der Checkout geht in der Regel durch, und die ausgefallene Prüfung wird festgehalten; ein Agent, dessen Identität sich nicht verifizieren lässt, wird weiterhin gestoppt. Gedacht für eine kurze Testphase. Die Änderung gilt nach Deaktivieren und erneutem Aktivieren des Plugins. |
| Browser agents with a signature | **Observe** | Prüft die Signatur eines KI-Agenten, der Ihre Website durchsucht, und hält das Ergebnis fest, ohne etwas zu ändern. **Enforce** ist in der Einstellung sichtbar, wirkt aber erst, wenn Trusteed die vollständige Signaturprüfung aktiviert (Geplant). **Off** prüft keine Signaturen. |
| WebMCP checkout tools | **Off** | Fügt Ihrer Checkout-Seite Werkzeuge für KI-Agenten hinzu, die Ihre Website durchsuchen. Sie geben nie die Bestellung auf und ziehen nie Geld ein: Der Käufer bestätigt. |
| Agent orders | **Off** | Erlaubt Trusteed, Versandtarife anzufragen und in Ihrem Shop Bestellungen für KI-Agenten anzulegen, über drei geschützte Verbindungen (`/quote`, `/orders`, `/orders/{id}/paid`). Eine Zahlung wird erst als bezahlt markiert, wenn Ihr eigenes Stripe- oder PayPal-Konto sie bestätigt; andernfalls wird die Bestellung auf **On hold** gesetzt, damit Sie sie prüfen. Zahlungen, die der Agent selbst abwickelt, sind in Erprobung (ohne echtes Geld). |

Auf derselben Seite: **Returns and withdrawal page**. Wählen Sie die veröffentlichte Seite, auf der Ihr Shop Rückgabe und Widerrufsrecht erklärt. Wählen Sie keine, nutzt das Plugin die WooCommerce-Seite „Erstattung und Rückgabe“ (WooCommerce → Einstellungen → Erweitert), sofern sie veröffentlicht ist.

Kauft ein KI-Assistent über Trusteed, erhält die Bestellung eine private Notiz, nur für Sie und Ihr Team sichtbar, mit dem Zeitpunkt, an dem die Freigabe erfasst wurde. Die Notiz enthält keine personenbezogenen Daten.

## Wenn Trusteed nicht erreichbar ist

Jede Prüfung im Checkout wartet höchstens 5 Sekunden. Antwortet Trusteed nicht, wendet das Plugin lokal eine begrenzte Auswahl Ihrer shopweiten Regeln an (zum Beispiel einen maximalen Bestellbetrag oder gesperrte Länder), anhand einer signierten Kopie Ihrer Regeln, die in den letzten Minuten heruntergeladen wurde, sofern eine vorliegt. Was dann mit dem Checkout eines Agenten geschieht, hängt von **If Trusteed does not answer** ab. Ein Ausfall hält für sich allein den Checkout eines Käufers nicht auf; das kann nur eine shopweite Regel, die Sie für alle festgelegt haben und die das Plugin lokal anwenden kann.

## Was Ihren Shop verlässt

Alle Anfragen nutzen HTTPS und gehen an die Trusteed-API (`api.trusteed.xyz`, sofern Ihre Installation nicht anders konfiguriert ist), mit Ausnahme der unten beschriebenen Zahlungsprüfungen. Die vollständige Liste, Anfrage für Anfrage, mit dem, was jede enthält und wann sie erfolgt, steht unter **External services** in [`readme.txt`](readme.txt). Kurz:

- **Katalog**: je veröffentlichtem Produkt Id, Name, SKU, Preis und Angebotspreis, Währung, Lagerstatus und -menge, Link, Beschreibung und Kurzbeschreibung (ohne Tags), Kategorien, Bilder (URL und Alt-Text), Schlagwörter, Typ und bei variablen Produkten ihre Varianten. Keine Kundendaten und nicht der Bestellverlauf.
- **Bei jedem Checkout, auch dem gewöhnlicher Kunden ganz ohne KI-Agent**: die Daten, die zur Prüfung Ihrer Regeln nötig sind: Warenkorbsumme, Währung, Artikelanzahl, Gutscheincodes, Produkt-Id, Menge und Einzelpreis jeder Zeile, Produktkategorien, Rechnungs- und Lieferland, Id der Zahlungsmethode und Signale wie „digitales Gut“ oder „Geschenkkarte“. Nicht Name, E-Mail, Telefonnummer oder Postanschrift des Kunden.
- **Wenn eine Bestellung auf Abgeschlossen gesetzt wird**, bei allen Bestellungen und nicht nur bei denen von Agenten: Bestell-Id und -nummer, Währung, Summe, Erstellungs- und Abschlussdatum und bei Agentenbestellungen die Trusteed-Referenz. Keine Kundendaten.
- **Wenn eine Agentenbestellung aufgegeben, erstattet oder storniert wird oder ihre Prüfungen nicht laufen konnten**: die Kennung des Agenten, die Bestell-Id und bei einer neuen Bestellung deren Summe und Währung.
- **Stündlich**: eine Meldung mit Ihren Einstellungen zur Steueranzeige sowie Adresse, Titel und letztem Änderungsdatum Ihrer veröffentlichten Seiten für AGB, Datenschutz und Rückgabe. Ist die letzte vollständige Katalogsynchronisierung älter als etwa 4,5 Stunden, wird eine vollständige eingereiht.
- **Einmal täglich, bei Änderung der Einstellungen und wenn sich der Zustand dieses Kontrollkästchens in den Einstellungen der WebMCP-Brücke ändert**: ein signierter Bericht mit der Plugin-Version, den Warenkorbsignalen, die es liefert, ob „Agent orders“ aktiv ist und ob die Einstellung „Catalog and score for browser agents“ der Brücke eingeschaltet ist. Diese Einstellung gehört zum separaten WebMCP-Brücken-Plugin und ist standardmäßig aus; dieses Plugin ändert sie nicht, es meldet nur ihren Zustand. Weicht die Uhr des Shop-Servers um mehr als 10 Minuten ab, schaltet Trusteed diese Einstellung nicht ein, bis die Uhrzeit korrigiert ist; das Ausschalten wird immer angewendet. [Übersetzung ohne muttersprachliche Prüfung]
- **Wenn Sie unter Payment methods die Stripe- oder PayPal-Option einschalten**: Ihr Stripe-Schlüssel oder Ihre PayPal-Zugangsdaten, von Ihrem Server an Trusteed gesendet, wenn Sie die Option einschalten, und erneut, wenn sich diese Zugangsdaten ändern. Standardmäßig aus. Wir empfehlen einen eingeschränkten Stripe-Schlüssel (`rk_…`) mit nur „PaymentIntents: Write“. Trusteed akzeptiert nur eingeschränkte Schlüssel (ein `sk_`-Schlüssel wird abgelehnt). Um die Weitergabe zu beenden, nutzen Sie die Schaltfläche zum Deaktivieren im Panel und widerrufen Sie den Schlüssel in Stripe. [Übersetzung ohne muttersprachliche Prüfung]
- **Wenn Sie Agent orders nutzen**: Ihr Shop fragt direkt bei Stripe oder PayPal, mit Ihren eigenen Zugangsdaten, ob die Zahlung eingegangen ist.

Trennen oder Deinstallieren benachrichtigt Trusteed außerdem, Ihren Shop zu deaktivieren.

## Trennen und deinstallieren

- **Disconnect store** (Verbindungsseite) beendet die Verbindung: Ihr API-Schlüssel läuft ab, der Shop wird als inaktiv markiert, sodass Agenten ihn nicht mehr erreichen, und das Plugin entfernt seine gespeicherten Zugangsdaten. Bereits synchronisierte Katalogdaten bleiben erhalten, damit ein erneutes Verbinden keine vollständige Synchronisierung braucht; zum Löschen siehe unsere [Datenschutzerklärung](https://trusteed.xyz/en/privacy).
- **Deaktivieren** stoppt das Plugin, trennt den Shop aber nicht. Trennen Sie zuerst.
- **Deinstallieren** bittet Trusteed, den Shop zu deaktivieren (ist es nicht erreichbar, läuft die Deinstallation weiter), und entfernt dann alle Einstellungen und gespeicherten Geheimnisse des Plugins aus Ihrer Datenbank.

## Fehlerbehebung

Das Plugin schreibt seine Diagnosen nach **WooCommerce → Status → Protokolle**, Quelle `trusteed`. Schlüssel, Tokens, Autorisierungs-Header, Passwörter und E-Mail-Adressen werden maskiert, und Debug-Zeilen werden nur bei aktivem `WP_DEBUG` geschrieben. Kommt der Katalog nicht an, prüfen Sie, ob die geplanten Aufgaben Ihrer Website laufen, oder klicken Sie auf **Sync catalog now**.

## FAQ

**Nimmt Trusteed Zahlungen entgegen?** Nein. Ihre Zahlungsmethoden ziehen die Zahlung ein, auf Ihre eigenen Konten. Trusteed sieht nie Kartennummern.

**Welche Agenten funktionieren?** Agenten, die das Model Context Protocol (MCP) unterstützen, zum Beispiel Claude oder ChatGPT, oder solche, die mit LangChain, CrewAI oder dem Vercel AI SDK gebaut wurden.

**Verlangsamt es meinen Shop?** Die Seiten Ihres Shops warten nicht auf Trusteed. Im Checkout bittet das Plugin Trusteed, Ihre Regeln zu prüfen, und wartet höchstens 5 Sekunden. Katalogänderungen werden im Hintergrund gesendet, und es gibt eine Meldung pro Stunde.

**Verlassen Kundendaten meinen Shop?** Das Plugin sendet keine Namen, E-Mail-Adressen, Telefonnummern oder Postanschriften von Kunden. Es sendet aber Rechnungs- und Lieferland sowie den Warenkorb im Checkout und die Summen abgeschlossener Bestellungen: siehe „Was Ihren Shop verlässt“.

## Support

- E-Mail: support@trusteed.xyz
- Issues: [GitHub](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues)
- Sicherheitsmeldungen: siehe [SECURITY.md](SECURITY.md)
- Sicherheitsdanksagungen: siehe [SECURITY.md](SECURITY.md)

## Änderungsprotokoll

Alle Versionen: [CHANGELOG.md](CHANGELOG.md).

## Lizenz

GPL-2.0-or-later. Den vollständigen Text finden Sie in [LICENSE](LICENSE).
