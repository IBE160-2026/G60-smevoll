# Testblokkeringsliste — Focus App

Faste sider for manuelle tester av blokkering (Epic 2). Testene i `test-setup/manual-test-plan.md` viser hit i stedet for å finne på egne sider. Senere stories (2.2–2.8) bruker lista slik den står her, og Story 5.4 sjekker og utvider den.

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

Regelen (AD-14): en oppføring blokkerer seg selv og alle underdomener (`www.`, `m.` osv.), men ikke andre domener (`notyoutube.com`, `youtube.com.evil.net`, `youtu.be`).

## Slik lastes lista

1. Installer utvidelsen fra `extension/` (se README). En ny installasjon starter med de fire standardsidene.
2. Åpne Focus App-fanen og klikk «Blokkeringsliste».
3. Lim inn `https://youtu.be/dQw4w9WgXcQ` i feltet og klikk «Legg til» (eller trykk Enter). Forhåndsvisningen skal vise «Lagres som youtu.be».
4. Kontroller at lista nå viser instagram.com, reddit.com, tiktok.com, youtu.be og youtube.com, og at `m.youtube.com` og `wikipedia.org` ikke står der.

Lista kan også leses i service worker-konsollen med `await chrome.storage.local.get('blocklist')`.

## Slik nullstilles lista

Fjern utvidelsen på `chrome://extensions` («Fjern»), og last `extension/` inn på nytt («Last inn upakket»). Da slettes all lagret tilstand, og lista er tilbake til de fire standardsidene. Gjenta deretter steg 2–4 over hvis testen trenger `youtu.be`.

Merk: å laste utvidelsen på nytt med oppdateringsknappen beholder lagret tilstand og nullstiller derfor ikke lista.
