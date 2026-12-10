[English](README.md) | [Español](README.es.md) | [Français](README.fr.md) | **Deutsch**

# Trusteed Agentic Commerce für WooCommerce

KI-Agenten sind eine neue Art von Online-Käufern. Mit Trusteed, dem Netzwerk, das Unternehmen und Agenten verbindet, können sie zu Ihren Bedingungen in Ihrem Shop einkaufen.

- Legen Sie Ihre Geschäftsregeln fest: wer kaufen darf, bis zu welchem Betrag, welche Kategorien Sie Agenten nicht anbieten, Preisgrenzen, Lagerbestände, die Sie vor betrügerischen Agenten schützen, und mehr.
- Erhalten Sie signierte Belege. Jeder Kauf, den ein Agent per MCP über Trusteed tätigt, erzeugt einen kryptografisch signierten, überprüfbaren Beleg, in dem jede spätere Änderung seines Inhalts erkannt wird und der festhält, was der Agent tatsächlich getan hat, eine überprüfbare Aufzeichnung des signierten Kontexts der Operation (sie belegt nicht die Identität des Agenten). Noch keine *qualifizierte* Signatur und kein qualifizierter Zeitstempel, sodass er für sich allein kein fertiger Streitfallnachweis für eine Bank oder ein Gericht ist.
- Sehen Sie, was Agenten tun: wie viel sie ausgeben, was sie kaufen und wie oft.
- Sperren Sie Agenten, die gefährlich wirken oder Probleme verursachen.
- Nehmen Sie Käufe in digitalen Währungen über das X402-Protokoll an.
- Lassen Sie Agenten und Händler direkt miteinander handeln, Peer-to-Peer.
- Prüfen Sie, ob Agenten bei Ihnen einkaufen können. Das Agent-Readiness-Dashboard testet live, ob KI-Agenten heute wirklich in Ihrem Shop einkaufen können. Es bietet drei unabhängige Ansichten (was andere sagen, was Sie versprechen im Vergleich zu dem, was Sie tun, was wir beobachtet haben), und nichts wird bewertet, bevor es verifiziert ist.

## Video-Anleitung

Überblick über das Plugin: Installation, Shop verbinden und jedes Panel nutzen. Video auf Englisch (Untertitel verfügbar) oder Spanisch.

[![English (Englisch)](assets/video-preview-en.gif)](https://youtu.be/GygOzOj7U7A)

[English (Englisch)](https://youtu.be/GygOzOj7U7A) · [Español (Spanisch)](https://youtu.be/oEEeFR15Rm4)

## Screenshots

Jedes Panel unten entspricht einem Eintrag im **Trusteed**-Menü innerhalb von WooCommerce.

| Startseite | Trust Center | Meine Verkäufe |
|------|--------------|----------|
| ![Home](assets/screenshots/home.png) | ![Trust Center](assets/screenshots/trust-center.png) | ![My Sales](assets/screenshots/my-sales.png) |

| Meine Regeln | Agenten | Merchant Center |
|----------|--------|-----------------|
| ![My Rules](assets/screenshots/my-rules.png) | ![Agents](assets/screenshots/agents.png) | ![Merchant Center](assets/screenshots/merchant-center.png) |

| Vertrauensbelege (Meine Verkäufe → KI-Verkäufe) | Agent Readiness |
|--------------------------------------|------------------|
| ![Trust Receipts](assets/screenshots/ai-receipts.png) | ![Agent Readiness](assets/screenshots/agent-readiness.png) |

Jeder Kauf, den ein Agent per MCP über Trusteed tätigt, erzeugt einen kryptografisch signierten, überprüfbaren Vertrauensbeleg (Trust Receipt), einen Datensatz, in dem jede spätere Änderung erkannt wird, der unter **Meine Verkäufe → KI-Verkäufe** aufgeführt wird. Mit einem Klick auf eine Zeile sehen Sie die Details: Agenten-ID, aufgerufenes Tool, Input- und Output-Hashes, JWS. Den Beleg können Sie außerdem als ZIP-Datei herunterladen. Der Export ist ein überprüfbarer Nachweis der Agentenintegrität. Er dient als Absicherung, wenn ein Käufer behauptet, die Bestellung nie aufgegeben zu haben, ersetzt aber für sich allein nicht die Nachweise, die eine Bank oder ein Gericht im Streitfall verlangen kann. Andere Kaufwege (ACP REST, WebMCP, Browser-Zahlung) werden separat gemessen. Die gemessene Abdeckung wird unter /status und /api/v1/health (`trust_receipt_coverage`) veröffentlicht.

## Funktionen

Das Plugin verbindet Ihren Produktkatalog über das **Model Context Protocol (MCP)**, einen offenen Standard von Anthropic, mit KI-Einkaufsagenten. Es verarbeitet nie Zahlungen und greift nicht auf sensible Kundendaten zu. Der Checkout findet immer in Ihrem nativen WooCommerce-Checkout statt.

- MCP-Tools für Agenten: `search_products`, `browse_categories`, `get_product_details` und `create_cart`, das den Käufer zum nativen WooCommerce-Checkout weiterleitet.
- Automatische Katalogsynchronisierung. Produkte werden über WooCommerce-Hooks synchronisiert, wenn Sie sie erstellen, aktualisieren oder löschen, Lagerbestandsänderungen eingeschlossen, und auf der Einstellungsseite können Sie eine vollständige manuelle Synchronisierung starten. Ihren Shop verlassen nur öffentliche Katalogdaten (Titel, Beschreibungen, Preise, Bilder, Kategorien, Lagerbestand), nie personenbezogene Kundendaten, Bestellungen oder Zahlungsinformationen.
- Verifizierung des Agenten-Tokens: `create_cart` reicht das JWS-Token des Agenten an den Checkout weiter, sodass die Signatur- und Replay-Verifizierung (R002) im normalen Ablauf läuft.
- Freigabeschranke (HITL): konfigurierbare Human-in-the-Loop-Freigabe für hochwertige Agentenbestellungen.
- SSRF-Härtung: Die API-Basis-URL, die Ihre Zugangsdaten trägt, muss HTTPS sein und auf einer exakten Host-Allowlist stehen. Cloud-IMDS-Adressen (`169.254.0.0/16`, `100.100.100.200`, `metadata.google.internal`), IPv6-Unique-Local (`fc00::/7`) und Link-Local (`fe80::/10`) werden in jeder Umgebung gesperrt. Loopback und RFC1918 funktionieren nur nach ausdrücklicher Aktivierung von `TRUSTEED_ALLOW_LOCAL_API_BASE`, standardmäßig aus.
- Fail-Closed-Standardeinstellungen: Es wird nichts versendet, wenn das Enforcement-Secret leer ist, und für eine erneute Verbindung müssen Sie den Besitz der Domain nachweisen. Das schützt vor der Übernahme durch andere Händler.

## Kompatibilität

| Komponente | Unterstützt |
|-----------|-----------|
| WordPress | 6.0 – 7.0 |
| WooCommerce | 8.0 – 11.0 |
| PHP | 7.4+ (getestet mit 8.0–8.3) |

## Voraussetzungen

- WordPress 6.0+ mit WooCommerce 8.0+
- PHP 7.4 oder neuer
- Ein Trusteed-Konto ([kostenlos registrieren auf trusteed.xyz](https://trusteed.xyz))

## Installation

### Manueller Upload (empfohlen)

1. **Laden Sie die installierbare `.zip`** aus dem neuesten GitHub-Release herunter:
   [**⬇ Neuestes Release: trusteed-agentic-commerce-woocommerce-&lt;Version&gt;.zip**](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases/latest)
   oder durchsuchen Sie alle Versionen auf der [Releases-Seite](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases).
2. Im WordPress-Admin: **Plugins → Installieren → Plugin hochladen**.
3. Wählen Sie die heruntergeladene `.zip`-Datei aus und klicken Sie auf **Jetzt installieren**.
4. Klicken Sie auf **Aktivieren**.

### Aus dem Quellcode (die Zip selbst bauen)

```bash
git clone https://github.com/Trusteedxyz/agentic-commerce-woocommerce.git
cd agentic-commerce-woocommerce
bash build-zip.sh        # outputs dist/trusteed-agentic-commerce-woocommerce-<version>.zip
```

## Konfiguration

1. Melden Sie sich in Ihrem WordPress-**Admin** an.
2. Gehen Sie zu **WooCommerce → Trusteed** (oder zum Menüpunkt **Trusteed**).
3. Geben Sie Ihre Trusteed-E-Mail-Adresse und Ihr Passwort ein und klicken Sie auf **Connect my store**. Wenn Sie noch kein Konto haben, wird eines für Sie angelegt. Wenn Sie lieber kein Passwort verwenden, klicken Sie stattdessen auf **Connect with API key** und fügen Ihren API-Schlüssel von [trusteed.xyz/dashboard/settings](https://trusteed.xyz/dashboard/settings) ein. Die Oberfläche des Plugins ist auf Englisch, außer auf einer spanischsprachigen WordPress-Seite.
4. Das Plugin registriert Ihren Shop und synchronisiert Ihren Katalog. **Test connection** prüft die Verbindung, und **Sync catalog now** startet jederzeit eine vollständige Synchronisierung.

Nach der Verbindung kann jeder MCP-kompatible Agent (Claude, ChatGPT oder ein eigener Agent, gebaut mit LangChain, CrewAI, Vercel AI SDK und ähnlichen Tools) Ihre Produkte durchsuchen, Kategorien ansehen, Produktdetails lesen und Warenkörbe anlegen. Wenn der Kunde kaufen möchte, schickt ihn der Agent zu Ihrem nativen WooCommerce-Checkout, und Ihre bestehenden Zahlungs-Gateways (Stripe, PayPal, …) nehmen die Zahlung an.

Die vollständige Anleitung für Händler finden Sie in [`docs/MERCHANT_INSTALLATION_GUIDE.md`](docs/MERCHANT_INSTALLATION_GUIDE.md).

## FAQ

**Welche Daten werden übermittelt?** Nur Ihr öffentlicher Produktkatalog: Titel, Preise, Beschreibungen, Bilder, Kategorien und Lagerstatus. Keine personenbezogenen Kundendaten, Zahlungsdaten oder Bestellhistorie. Die gesamte Kommunikation läuft über HTTPS.

**Welche Agenten werden unterstützt?** Jeder MCP-kompatible Agent: Claude (Anthropic), ChatGPT (OpenAI) sowie eigene Agenten, gebaut mit LangChain, CrewAI, Vercel AI SDK oder jedem anderen Framework, das das Model Context Protocol unterstützt.

**Verlangsamt es meinen Shop?** Es fügt im Checkout eine Anfrage hinzu. Außerdem kommuniziert das Plugin mit Trusteed, wenn sich Ihr Katalog ändert und wenn ein Agent in Ihrem Shop handelt. Wenn ein Kunde eine Bestellung aufgibt, ob Agent oder Mensch, bittet das Plugin Trusteed, Ihre Regeln auszuwerten. Diese Anfrage läuft nach 5 Sekunden ab. Ist Trusteed nicht erreichbar, wendet das Plugin Ihre Regeln aus dem zuletzt geladenen signierten Snapshot an. Ist auch das nicht möglich, richtet sich das Ergebnis nach der Option `trusteed_failure_mode`: `enforce` (der Standard) blockiert die Bestellung, `observe` lässt sie zu.

## Das Dashboard zur Agenten-Bereitschaft

**Finden mich Agenten?** ist eine Seite in Ihrem Verwaltungsbereich, die eine
einzige Frage beantwortet: Wenn ein KI-Einkaufsagent Ihren Shop besucht, bekommt
er das, was Sie glauben, dass er bekommt?

Es wird nie eine einzelne Note angezeigt. Drei Spalten, die nicht gemittelt
werden, weil sie unterschiedliche Fragen beantworten und sich zu Recht
widersprechen können:

| Spalte | Was sie bedeutet |
| --- | --- |
| **Was ein Dritter sagt** | Das Urteil eines externen Scanners, wörtlich zitiert. Nie in eine eigene Skala übersetzt: Sobald man die Note eines anderen umrechnet, korrigiert man seine eigene Prüfung |
| **Stimmt überein, was Sie sagen, mit dem, was Sie tun?** | 16 Prüfungen, die das, was Ihr Shop **ankündigt**, mit dem vergleichen, was er **tatsächlich antwortet**. Genau das kann kein externer Scanner leisten: Es braucht Ihre Zugangsdaten |
| **Was wir gesehen haben** | Echter Agentenverkehr im gewählten Zeitraum: welche Agenten kamen, welche Werkzeuge sie nutzten, wie weit sie kamen und woran sie scheiterten |

Eine Prüfung, die nicht durchgeführt werden konnte, wird als **nicht geprüft**
ausgewiesen, mit Begründung. Sie wird nie stillschweigend verworfen und nie als
bestanden gewertet. «Wir konnten nicht nachsehen» und «wir haben nachgesehen und
es war in Ordnung» sind verschiedene Antworten, und die Seite sagt, welche gilt.

### Was jede Prüfung betrachtet

| Prüfung | Was sie erkennt |
| --- | --- |
| C1 | Sie kündigen Werkzeuge an, die Ihr Shop nicht bereitstellt |
| C2 | Sie kündigen ein Checkout-Protokoll an, dessen Endpunkt nicht antwortet |
| C3 | Der Katalogpreis ist nicht der berechnete Preis |
| C4 | Als verfügbar angekündigt, obwohl nicht verfügbar |
| C5 | Ihre Rückgaberichtlinie sagt je nach Quelle etwas anderes |
| C6 | Sie kündigen etwas als verfügbar an, das abgeschaltet ist |
| C7 | Aktivierte Regeln, die mangels Daten nicht greifen können |
| C8 | Ihre Regeln beobachten, blockieren aber nicht |
| C9 | Die angekündigte Authentifizierungsmethode funktioniert nicht |
| C10 | Ein Agent kann jeden Betrag ohne Ihre Bestätigung kaufen |
| C11 | Die Verkaufsstelle verwendet abgelaufene Regeln |
| C12 | Vorgänge ohne signierten Beleg |
| C13 | Angekündigte Adressen, die nicht funktionieren |
| C14 | Agenten sehen veraltete Daten Ihres Shops |
| C15 | Identitätsnachweise kurz vor Ablauf |
| C16 | Die zugesagte Lieferzeit ist nicht die eingehaltene |

Einige Prüfungen brauchen mehr als Ihre Einstellungen, und die Seite sagt es,
statt eine Lücke zu lassen:

- **Erfordert einen verbundenen Shop** (C3, C4, C5, C14): Sie vergleichen mit
  Ihrem echten Katalog, und ohne Zugangsdaten gibt es nichts zu vergleichen.
- **Erfordert ausgelieferte Bestellungen** (C16): Vergleicht Zusage und
  tatsächliche Einhaltung, was ohne Historie nicht möglich ist.
- **Diesmal gab es nichts zu vergleichen**: C12 etwa hat nichts zu prüfen, bevor
  ein Agent tatsächlich einen Kauf abgeschlossen hat. Das ist kein Durchfallen.

Die Prüfungen laufen einmal täglich, und die Seite zeigt das Ergebnis **mit
seinem Datum**, damit ein Urteil von gestern auch wie eines von gestern aussieht.
Ein gespeichertes «alles in Ordnung», das als aktuell dargestellt wird, wäre
genau die Selbsttäuschung, die diese Seite aufdecken soll.

## Änderungsprotokoll

### 2.5.18

- Hinzugefügt: neuer Tab „Agenturen mit Zugriff“ in den Einstellungen des Panels: Sie sehen, welche Agenturen die Daten Ihres Shops einsehen können, wann jede zuletzt zugegriffen hat und deren Zugriffsprotokoll. Einen ausstehenden Zugriff können Sie bestätigen oder jederzeit entziehen.
- Hinzugefügt: „Verkäufe nach Agent“: die Verkäufe, die Agenten in den letzten 30 Tagen getätigt haben, nach Agent und Kanal. Erscheint, sobald Trusteed die Daten hat.
- Hinzugefügt: eine Auswahl der Vertrauensstufe Ihrer Regeln für Agenten sowie die Möglichkeit, einen bestimmten Agenten zu sperren oder zuzulassen.
- Geändert: Beträge der Regeln werden in der Shop-Währung statt in Cent angezeigt; der Pflichtfeld-Hinweis erscheint nur, wenn das Feld fehlt.
- Geändert: Lässt sich eine Zahl nicht messen, zeigt das Panel „nicht gemessen“ statt 0.
- Geändert: verständlichere Texte zu Agenten-Aktionen in den Belegen und in den Bildschirmen für Vertrauensstufen und Agenten.
- Keine Änderungen an Datenbank oder Einstellungen: Nach dem Update ist nichts auszuführen.

### 2.5.17

- Geändert: Die Regel „Keine digitalen Güter für Agenten“ (R048) kann jetzt greifen. Das Plugin meldet Trusteed, welche Warenkorbartikel virtuell oder herunterladbar (oder Geschenkkarten) sind – ein Signal, das es zuvor nie gesendet hat. So blockiert die Regel, die Sie unter „Meine Regeln“ wählen, Agentenkäufe dieser Produkte.

### 2.5.16

- Geändert: Markenbereinigung. Der Admin-Hinweis, die Composer-Metadaten und der User-Agent-Header verwenden jetzt den Namen Trusteed. Diese Version enthält auch die Änderungen von 2.5.12 bis 2.5.15, die nicht als eigene Versionen veröffentlicht wurden.

Vollständiger Verlauf aller Versionen (auf Englisch): [CHANGELOG.md](CHANGELOG.md).

## Support

- Support-E-Mail: support@trusteed.xyz
- GitHub-Issues: [github.com/Trusteedxyz/agentic-commerce-woocommerce/issues](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues)

## Lizenz

GPL-2.0-or-later. Den vollständigen Text finden Sie in [LICENSE](LICENSE).
