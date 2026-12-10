# Testblokkeringsliste — Focus App

Faste sider for manuelle tester av blokkering (Epic 2). Testene i `test-setup/manual-test-plan.md` viser hit i stedet for å finne på egne sider. Lista er sjekket mot den ferdige testplanen i Story 5.4: hvert domene planen bruker, står i en av tabellene under.

## Sidene

| Side | På lista? | Hvorfor den er med |
|------|-----------|--------------------|
| `youtube.com` | Ja, standard | Standardoppføring. Åpnes som `https://www.youtube.com/`. |
| `tiktok.com` | Ja, standard | Standardoppføring. |
| `instagram.com` | Ja, standard | Standardoppføring. |
| `reddit.com` | Ja, standard | Standardoppføring. Åpnes som `https://www.reddit.com/`. |
| `youtu.be` | Ja, egen oppføring | Et annet domene for samme tjeneste. Det dekkes ikke av `youtube.com` og må legges til selv. Test med `https://youtu.be/dQw4w9WgXcQ`. |
| `m.youtube.com` | Nei, dekkes av `youtube.com` | Underdomene: blokkeres fordi `youtube.com` står på lista. Å legge det til gir «youtube.com er allerede på blokkeringslista.». |
| `wikipedia.org` | Nei, aldri | Kontrollside som aldri skal blokkeres. Brukes til å «forlate» en blokkert side og til å sjekke at ingenting skjer på vanlige sider. |

## Midlertidige oppføringer

Noen tester legger til en side selv og fjerner den igjen med «Fjern» når testen er ferdig. De hører ikke til testlista og skal ikke stå der etter testen.

| Side | Brukes i | Hvorfor |
|------|----------|---------|
| `wikipedia.org` | MT-2.1-02 | Lim inn en hel adresse (`https://www.Wikipedia.org/wiki/Fjord`). Unntaket fra «Nei, aldri» over: står bare på lista under denne testen og fjernes straks etterpå, siden wikipedia.org ellers er kontrollsiden. |
| `no.wikipedia.org` | MT-2.1-02 | Bare forhåndsvisningen «Lagres som no.wikipedia.org»; legges ikke til. Brukes også som vanlig side i MT-4.3-02. |
| `aftenposten.no` | MT-2.1-07 | Legges til og fjernes med bare tastatur. |
| `chromewebstore.google.com` | MT-2.8-03 | En side der varselvinduet ikke kan vises (Chrome Nettmarked). |
| `w3.org` | MT-2.8-04 | En PDF på en blokkert side (`https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`). |

Regelen (AD-14): en oppføring blokkerer seg selv og alle underdomener (`www.`, `m.` osv.), men ikke andre domener (`notyoutube.com`, `youtube.com.evil.net`, `youtu.be`).

## Slik lastes lista

1. Installer utvidelsen fra `extension/` (se README). En ny installasjon starter med de fire standardsidene.
2. Åpne Focus App-fanen og klikk «Blokkeringsliste».
3. Lim inn `https://youtu.be/dQw4w9WgXcQ` i feltet og klikk «Legg til» (eller trykk Enter). Forhåndsvisningen skal vise «Lagres som youtu.be».
4. Kontroller at lista nå viser instagram.com, reddit.com, tiktok.com, youtu.be og youtube.com, og at `m.youtube.com` og `wikipedia.org` ikke står der.

Lista kan også leses i service worker-konsollen med `await chrome.storage.local.get('blocklist')`.

## Slik nullstilles lista (ren tilstand)

Fjern utvidelsen på `chrome://extensions` («Fjern»), og last `extension/` inn på nytt («Last inn upakket»). Da slettes all lagret tilstand, og lista er tilbake til de fire standardsidene. Gjenta deretter steg 2–4 over hvis testen trenger `youtu.be`.

Merk: å laste utvidelsen på nytt med oppdateringsknappen beholder lagret tilstand og nullstiller derfor ikke lista.
