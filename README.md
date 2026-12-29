# Wild Rabbit Barbershop: site

Propunere de site. HTML, CSS și JavaScript simplu, fără instalare, fără chei API și fără servicii cu plată. Tot ce se publică este în folderul `site/`.

## Cum îl deschizi

Dublu clic pe `site/index.html`.

## Cum îl publici

**GitHub Pages**

1. Urcă folderul `wild-rabbit` ca repository, pe ramura `main`.
2. În repository: Settings → Pages → Source: **GitHub Actions**.
3. La fiecare modificare pe `main`, site-ul se publică singur. Adresa reală ajunge automat în pagină, pentru Google și pentru previzualizarea de pe Facebook.

**Hosting propriu**

1. Din folderul `wild-rabbit`, pune o singură dată adresa reală în pagină: `bash unelte/adresa.sh https://domeniul-tau.md`
2. Copiază conținutul folderului `site/` în rădăcina hostingului.

Fără pasul 1 site-ul merge, dar linkul trimis pe Facebook sau pe Messenger apare fără imagine.

## Unde se schimbă datele

| Ce | Unde |
| --- | --- |
| Prețuri și durate | `site/index.html`, secțiunea `#servicii`: textul vizibil plus `data-top` și `data-grand` |
| Program | `site/index.html` (hero, contact și datele pentru Google din `<head>`) și `ORAR` în `site/js/main.js` |
| Barberi | `site/index.html`, secțiunea `#echipa`, și `LOC` în `site/js/main.js` (numele și codul din Altegio) |
| Fotografii din lookbook | `site/assets/img/look-*`, câte două mărimi pentru fiecare |

## De unde vin datele

Prețurile, duratele, echipa, adresele și programul sunt luate pe 29.12.2026 din calendarul oficial de programări al salonului: [Botanica](https://n802082.alteg.io/) și [Telecentru](https://n745031.alteg.io/). Telefonul și Instagramul sunt din [profilul de Instagram](https://www.instagram.com/wildrabbit_barbershop/).

## Imaginile

| Fișier | Sursa |
| --- | --- |
| `logo-*` | logo-ul oficial, neschimbat ca desen, cu fundal transparent |
| `echipa-*` | portretele din profilurile de programare ale salonului, decupate și trecute în alb-negru |
| `hero-*` | Unsplash, @richardm1lle (JnBFuqiW3SE) |
| `look-cape` | Unsplash, @onatecan (fE42nRlBcG8) |
| `look-profil` | Unsplash, @ebadi__ahmad (S3GxGKyGPWM) |
| `look-barba` | Unsplash, @mrshave (4k60yfGy7fU) |
| `look-spate` | Unsplash, @gnhearingglobal (1FvgDPKNOUw) |
| `look-linie` | Unsplash, @megbagshaw (YmaaUNbHHtw) |
| `look-pieptan` | Unsplash, @mostafa_meraji (z2qyry-n-PA) |
| `look-pompadour` | Unsplash, @yash_mevawala (P43ZFLGgH38) |
| `look-masina` | Unsplash, @reddfrancisco (PDDvMlScofU) |
| `atm-salon` | Unsplash, @itsdilman (U0ahbhEeUdE) |
| `atm-scaun` | Unsplash, @orangetiephotography (dU6eE_j2My8) |
| `atm-ras` | Unsplash, @seteph (IvQeAVeJULw) |
| `iepure-spate`, `pelerina`, `grain`, urechile, blana | desenate prin cod pentru acest site |
| `harta.svg` | desenată din date © OpenStreetMap |

Fotografiile Unsplash sunt folosite sub [licența Unsplash](https://unsplash.com/license). Pe site scrie că sunt demonstrative. Înainte de lansare, merită înlocuite cu lucrări reale ale echipei.

Fonturile Anybody și Onest sunt sub licența SIL Open Font License și se încarcă din site, nu de pe servere externe.
